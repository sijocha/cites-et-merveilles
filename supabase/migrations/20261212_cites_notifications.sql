-- Notifications « à ton tour » : abonnements push de chaque joueur, par place (0 ou 1), lus seulement par la fonction « cites ».
alter table public.cm_secrets add column if not exists push jsonb not null default '{}';
