-- =====================================================================
-- Lemaire Rénovation — tables Supabase
-- Chaque table garde le document complet (colonne data, au format JSON)
-- et expose des colonnes lisibles générées automatiquement (tableau de bord Supabase).
--
-- Sécurité : la sécurité au niveau des lignes (RLS) est activée SANS aucune politique.
-- Personne ne peut lire ou écrire avec la clé publique : seule l'Edge Function « api »
-- (clé de service + code PIN) accède aux données.
--
-- À exécuter une fois : Supabase → SQL Editor → coller ce fichier → Run.
-- Puis exécuter seed.sql pour charger les données de démo.
-- =====================================================================

create table if not exists public.lemaire_entreprise (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  nom text generated always as (data->>'nom') stored
);

create table if not exists public.lemaire_meta (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.lemaire_prix (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  code text generated always as (data->>'code') stored,
  categorie text generated always as (data->>'cat') stored,
  designation text generated always as (data->>'designation') stored,
  unite text generated always as (data->>'unite') stored,
  prix_unitaire_ht numeric generated always as ((data->>'pu')::numeric) stored,
  tva numeric generated always as ((data->>'tva')::numeric) stored
);

create table if not exists public.lemaire_ouvriers (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  prenom text generated always as (data->>'prenom') stored,
  nom text generated always as (data->>'nom') stored,
  metier text generated always as (data->>'metier') stored,
  telephone text generated always as (data->>'tel') stored
);

create table if not exists public.lemaire_clients (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  civilite text generated always as (data->>'civ') stored,
  prenom text generated always as (data->>'prenom') stored,
  nom text generated always as (data->>'nom') stored,
  ville text generated always as (data->>'ville') stored,
  telephone text generated always as (data->>'tel') stored,
  email text generated always as (data->>'email') stored
);

create table if not exists public.lemaire_chantiers (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  client_id text generated always as (data->>'clientId') stored,
  titre text generated always as (data->>'titre') stored,
  statut text generated always as (data->>'statut') stored,
  ville text generated always as (data->>'ville') stored,
  debut text generated always as (data->>'debut') stored,
  fin text generated always as (data->>'fin') stored,
  budget numeric generated always as ((data->>'budget')::numeric) stored
);

create table if not exists public.lemaire_devis (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  numero text generated always as (data->>'numero') stored,
  client_id text generated always as (data->>'clientId') stored,
  titre text generated always as (data->>'titre') stored,
  etape text generated always as (data->>'stage') stored,
  date_creation text generated always as (data->>'dateCreation') stored
);

create table if not exists public.lemaire_factures (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  fournisseur text generated always as (data->>'fournisseur') stored,
  numero text generated always as (data->>'numero') stored,
  chantier_id text generated always as (data->>'chantierId') stored,
  statut text generated always as (data->>'statut') stored,
  total_ttc numeric generated always as ((data->>'ttc')::numeric) stored
);

create table if not exists public.lemaire_planning (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  ouvrier_id text generated always as (data->>'ouvrierId') stored,
  chantier_id text generated always as (data->>'chantierId') stored,
  jour text generated always as (data->>'date') stored,
  debut text generated always as (data->>'debut') stored,
  fin text generated always as (data->>'fin') stored
);

create table if not exists public.lemaire_visuels (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  style text generated always as (data->>'style') stored
);

alter table public.lemaire_entreprise enable row level security;
alter table public.lemaire_meta enable row level security;
alter table public.lemaire_prix enable row level security;
alter table public.lemaire_ouvriers enable row level security;
alter table public.lemaire_clients enable row level security;
alter table public.lemaire_chantiers enable row level security;
alter table public.lemaire_devis enable row level security;
alter table public.lemaire_factures enable row level security;
alter table public.lemaire_planning enable row level security;
alter table public.lemaire_visuels enable row level security;
