// =====================================================================
// Lemaire Rénovation — Edge Function « api » (Supabase, Deno)
// Routes (POST) : /status · /ai (streaming) · /image · /sms · /data
// Toute requête sans le bon code PIN (en-tête x-app-pin) est refusée.
// Les clés restent ici, dans les secrets Supabase : jamais dans le navigateur.
//
// Déploiement : supabase functions deploy api --no-verify-jwt
// Secrets      : supabase secrets set APP_PIN=… ANTHROPIC_API_KEY=… (voir README)
// =====================================================================
import Anthropic from "npm:@anthropic-ai/sdk@1.4.0";

const env = (k: string) => Deno.env.get(k) ?? "";
const SMART = "claude-sonnet-5-5"; // devis, estimation, lecture des factures
const FAST = "claude-haiku-5-5"; // messages courts (ouvriers, relances)
const MODELS = new Set([SMART, FAST]);
const FALLBACK_BETA = "server-side-fallback-2026-07-01";
const COLLS = ["entreprise", "meta", "prix", "ouvriers", "clients", "devis", "chantiers", "factures", "planning", "visuels"];

const cors: Record<string, string> = {
  "Access-Control-Allow-Origin": env("ALLOWED_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-app-pin",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json; charset=utf-8" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Comparaison à temps constant du code PIN */
function samePin(a: string, b: string) {
  if (!a || !b) return false;
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

function imageProvider(): "openai" | "gemini" | "replicate" | null {
  const has = { openai: !!env("OPENAI_API_KEY"), gemini: !!env("GEMINI_API_KEY"), replicate: !!env("REPLICATE_API_TOKEN") };
  const pref = env("IMAGE_PROVIDER").toLowerCase() as keyof typeof has;
  if (pref && has[pref]) return pref;
  return has.gemini ? "gemini" : has.openai ? "openai" : has.replicate ? "replicate" : null;
}
function smsProvider(): "brevo" | "twilio" | null {
  if (env("BREVO_API_KEY")) return "brevo";
  if (env("TWILIO_ACCOUNT_SID") && env("TWILIO_AUTH_TOKEN") && env("TWILIO_FROM")) return "twilio";
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "Méthode non autorisée" });
  const route = new URL(req.url).pathname.split("/").filter(Boolean).pop();
  const PIN = env("APP_PIN");
  if (!PIN) return json(500, { error: "APP_PIN manquant dans les secrets Supabase", code: "config" });
  if (!samePin(req.headers.get("x-app-pin") ?? "", PIN)) { await sleep(900); return json(401, { error: "Code PIN invalide", code: "pin" }); }
  let body: any = {};
  try { body = await req.json(); } catch { body = {}; }
  try {
    switch (route) {
      case "status": return json(200, { ok: true, text: !!env("ANTHROPIC_API_KEY"), image: imageProvider(), sms: smsProvider(), sync: !!(env("SUPABASE_URL") && env("SUPABASE_SERVICE_ROLE_KEY")), models: [SMART, FAST] });
      case "ai": return await ai(body);
      case "image": return await image(body);
      case "sms": return await sms(body);
      case "data": return await data(body);
      default: return json(404, { error: "Route inconnue" });
    }
  } catch (e) {
    console.error(e);
    return json(500, { error: (e as Error)?.message ?? "Erreur serveur" });
  }
});

/* ---------------------------------------------------------------------
   IA texte — Claude, réponse en streaming (événements SSE de l'API Anthropic)
   --------------------------------------------------------------------- */
function frenchError(e: any) {
  const st = e?.status ?? 500;
  if (st === 401 || st === 403) return { status: st, message: "Clé ANTHROPIC_API_KEY refusée : vérifie-la dans les secrets Supabase." };
  if (st === 429) return { status: st, message: "Trop de demandes en même temps. Réessaie dans quelques secondes." };
  if (st === 529 || st === 503) return { status: st, message: "Le service IA est surchargé. Réessaie dans un instant." };
  return { status: st, message: e?.message ?? "Erreur IA" };
}
async function ai(b: any) {
  const key = env("ANTHROPIC_API_KEY");
  if (!key) return json(400, { error: "Ajoute ANTHROPIC_API_KEY dans les secrets Supabase pour activer", code: "nokey" });
  if (!Array.isArray(b.messages) || !b.messages.length) return json(400, { error: "Requête vide" });
  const model = MODELS.has(b.model) ? b.model : SMART;
  const effort = ["low", "medium", "high"].includes(b.output_config?.effort) ? b.output_config.effort : model === SMART ? "medium" : "low";
  const params: any = {
    model,
    max_tokens: Math.min(Math.max(Number(b.max_tokens) || 2000, 256), 8000),
    system: b.system,
    messages: b.messages,
    output_config: { effort },
    // Sonnet 5.5 : pas de réflexion avant d'écrire (le devis s'écrit tout de suite) · Haiku 5.5 : réflexion désactivée
    thinking: model === SMART ? { type: "between_tools" } : { type: "disabled" },
  };
  const client = new Anthropic({ apiKey: key, maxRetries: 1 });
  // Sonnet : bascule automatique côté serveur si la demande est refusée par un filtre de sécurité
  const stream: any = model === SMART
    ? client.beta.messages.stream({ ...params, betas: [FALLBACK_BETA], fallbacks: "default" })
    : client.messages.stream(params);
  const enc = new TextEncoder();
  const out = new ReadableStream({
    async start(controller) {
      const send = (ev: unknown) => controller.enqueue(enc.encode(`event: ${(ev as any).type}\ndata: ${JSON.stringify(ev)}\n\n`));
      try {
        for await (const ev of stream) send(ev);
      } catch (e) {
        const fe = frenchError(e);
        send({ type: "error", error: { type: "api_error", status: fe.status, message: fe.message } });
      } finally {
        controller.close();
      }
    },
    cancel() { try { stream.abort?.(); } catch { /* ignore */ } },
  });
  return new Response(out, { headers: { ...cors, "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" } });
}

/* ---------------------------------------------------------------------
   Visualisation — retouche d'image (Gemini, OpenAI ou Replicate)
   --------------------------------------------------------------------- */
function toBase64(buf: ArrayBuffer) {
  const u = new Uint8Array(buf); let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromBase64(b64: string) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
async function urlToDataURL(url: string) {
  const r = await fetch(url); if (!r.ok) throw new Error("Image générée introuvable");
  return `data:${r.headers.get("content-type") || "image/jpeg"};base64,${toBase64(await r.arrayBuffer())}`;
}
async function image(b: any) {
  const prov = imageProvider();
  if (!prov) return json(400, { error: "Ajoute OPENAI_API_KEY, GEMINI_API_KEY ou REPLICATE_API_TOKEN dans les secrets Supabase pour activer", code: "nokey" });
  const m = /^data:([^;]+);base64,(.+)$/.exec(String(b.image || ""));
  if (!m) return json(400, { error: "Photo manquante" });
  const [, mime, data] = m;
  const prompt = String(b.prompt || "").slice(0, 4000);

  if (prov === "gemini") {
    const model = env("GEMINI_IMAGE_MODEL") || "gemini-3.1-flash-image";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env("GEMINI_API_KEY") },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }, { inline_data: { mime_type: mime, data } }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"] } }),
    });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) return json(502, { error: "Gemini : " + (j?.error?.message ?? r.statusText) });
    const parts = j?.candidates?.[0]?.content?.parts ?? [];
    const img = parts.find((p: any) => p.inlineData || p.inline_data);
    if (!img) return json(502, { error: "Gemini n'a pas renvoyé d'image" });
    const d = img.inlineData || img.inline_data;
    return json(200, { image: `data:${d.mimeType || d.mime_type || "image/png"};base64,${d.data}`, provider: "gemini" });
  }

  if (prov === "openai") {
    const fd = new FormData();
    fd.append("model", env("OPENAI_IMAGE_MODEL") || "gpt-image-2");
    fd.append("image", new Blob([fromBase64(data)], { type: mime }), "piece.jpg");
    fd.append("prompt", prompt);
    const r = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${env("OPENAI_API_KEY")}` }, body: fd });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) return json(502, { error: "OpenAI : " + (j?.error?.message ?? r.statusText) });
    const it = j?.data?.[0];
    if (it?.b64_json) return json(200, { image: `data:image/png;base64,${it.b64_json}`, provider: "openai" });
    if (it?.url) return json(200, { image: await urlToDataURL(it.url), provider: "openai" });
    return json(502, { error: "OpenAI n'a pas renvoyé d'image" });
  }

  // Replicate
  const token = env("REPLICATE_API_TOKEN");
  const model = env("REPLICATE_MODEL") || "black-forest-labs/flux-kontext-pro";
  const H = { Authorization: `Bearer ${token}`, "content-type": "application/json" };
  let r = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
    method: "POST",
    headers: { ...H, Prefer: "wait=55" },
    body: JSON.stringify({ input: { prompt, input_image: `data:${mime};base64,${data}`, output_format: "jpg" } }),
  });
  let p: any = await r.json().catch(() => ({}));
  if (!r.ok) return json(502, { error: "Replicate : " + (p?.detail ?? r.statusText) });
  const t0 = Date.now();
  while (["starting", "processing"].includes(p.status) && Date.now() - t0 < 120000) {
    await sleep(2000);
    r = await fetch(p.urls.get, { headers: H });
    p = await r.json();
  }
  if (p.status !== "succeeded") return json(502, { error: "Replicate : " + (p.error ?? "génération non terminée") });
  const url = Array.isArray(p.output) ? p.output[0] : p.output;
  return json(200, { image: await urlToDataURL(url), provider: "replicate" });
}

/* ---------------------------------------------------------------------
   SMS — Brevo ou Twilio
   --------------------------------------------------------------------- */
async function sms(b: any) {
  const to = String(b.to || "").replace(/[^\d+]/g, "");
  const text = String(b.text || "").trim().slice(0, 640);
  if (!/^\+\d{8,15}$/.test(to) || !text) return json(400, { error: "Numéro (format +33…) ou message invalide" });
  const prov = smsProvider();
  if (!prov) return json(400, { error: "Ajoute BREVO_API_KEY (ou les clés Twilio) dans les secrets Supabase pour envoyer de vrais SMS", code: "nokey" });

  if (prov === "brevo") {
    const sender = (env("SMS_SENDER") || "Lemaire").replace(/[^A-Za-z0-9]/g, "").slice(0, 11) || "Lemaire";
    const recipient = to.replace("+", "");
    const headers = { "api-key": env("BREVO_API_KEY"), "content-type": "application/json", accept: "application/json" };
    let r = await fetch("https://api.brevo.com/v3/transactionalSMS/send", { method: "POST", headers, body: JSON.stringify({ sender, recipient, content: text }) });
    if (r.status === 404 || r.status === 405) {
      // Ancien point d'accès Brevo (encore actif)
      r = await fetch("https://api.brevo.com/v3/transactionalSMS/sms", { method: "POST", headers, body: JSON.stringify({ sender, recipient, content: text, type: "transactional" }) });
    }
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) return json(502, { error: "Brevo : " + (j?.message ?? r.statusText) });
    return json(200, { ok: true, provider: "brevo", id: j?.messageId ?? j?.reference ?? null });
  }

  const sid = env("TWILIO_ACCOUNT_SID"), tok = env("TWILIO_AUTH_TOKEN");
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(`${sid}:${tok}`), "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ To: to, From: env("TWILIO_FROM"), Body: text }),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) return json(502, { error: "Twilio : " + (j?.message ?? r.statusText) });
  return json(200, { ok: true, provider: "twilio", id: j?.sid ?? null });
}

/* ---------------------------------------------------------------------
   Données — tables lemaire_* (clé de service, jamais exposée au navigateur)
   --------------------------------------------------------------------- */
async function data(b: any) {
  const url = env("SUPABASE_URL"), key = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return json(400, { error: "Synchronisation indisponible" });
  const H = { apikey: key, Authorization: `Bearer ${key}`, "content-type": "application/json" };
  const tbl = (c: string) => `${url}/rest/v1/lemaire_${c}`;

  if (b.op === "load") {
    const out: Record<string, unknown> = {};
    await Promise.all(COLLS.map(async (c) => {
      const r = await fetch(`${tbl(c)}?select=id,data&limit=5000`, { headers: H });
      if (!r.ok) throw new Error(`Lecture de lemaire_${c} impossible (${r.status}) : as-tu exécuté schema.sql ?`);
      const rows: any[] = await r.json();
      out[c] = c === "entreprise" || c === "meta" ? (rows[0]?.data ?? null) : rows.map((x) => x.data);
    }));
    return json(200, { ok: true, data: out });
  }

  if (b.op === "save") {
    const now = new Date().toISOString();
    for (const [c, arr] of Object.entries(b.upserts ?? {})) {
      if (!COLLS.includes(c) || !Array.isArray(arr)) continue;
      if (b.replace && c !== "entreprise" && c !== "meta") await fetch(`${tbl(c)}?id=not.is.null`, { method: "DELETE", headers: H });
      const rows = (arr as any[]).filter((o) => o && o.id != null).map((o) => ({ id: String(o.id), data: o.data, updated_at: now }));
      for (let i = 0; i < rows.length; i += 500) {
        const r = await fetch(`${tbl(c)}?on_conflict=id`, { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows.slice(i, i + 500)) });
        if (!r.ok) throw new Error(`Enregistrement de ${c} impossible (${r.status}) : ${await r.text()}`);
      }
    }
    for (const [c, ids] of Object.entries(b.deletes ?? {})) {
      if (!COLLS.includes(c) || !Array.isArray(ids) || !ids.length) continue;
      const list = (ids as string[]).map((x) => `"${String(x).replace(/"/g, "")}"`).join(",");
      await fetch(`${tbl(c)}?id=in.(${encodeURIComponent(list)})`, { method: "DELETE", headers: H });
    }
    return json(200, { ok: true });
  }
  return json(400, { error: "Opération inconnue" });
}
