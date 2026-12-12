-- Cités & Merveilles : parties en ligne (projet partagé « somme-toute », tables préfixées cm_).
-- cm_games : la vue publique de chaque partie (sans secrets), lisible par tous, diffusée en temps réel.
-- cm_secrets : l'état complet et les empreintes des jetons des joueurs ; aucune politique RLS = lisible
-- seulement par la fonction « cites » (clé de service). Personne n'écrit directement dans ces tables.
create table if not exists public.cm_games (
  code text primary key,
  status text not null default 'waiting' check (status in ('waiting', 'prologue', 'playing', 'finished')),
  version integer not null default 0,
  host_name text,
  guest_name text,
  public_state jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.cm_secrets (
  code text primary key references public.cm_games (code) on delete cascade,
  tokens text[] not null default '{}',
  host_setup jsonb,
  state jsonb
);
alter table public.cm_games enable row level security;
alter table public.cm_secrets enable row level security;
drop policy if exists "cm_games lisible par tous" on public.cm_games;
create policy "cm_games lisible par tous" on public.cm_games for select to anon, authenticated using (true);
revoke insert, update, delete on public.cm_games from anon, authenticated;
revoke all on public.cm_secrets from anon, authenticated;
alter publication supabase_realtime add table public.cm_games;
