-- ═══════════════════════════════════════════════════════════
-- user_items — o que hoje se perde ao trocar de telemóvel
-- ═══════════════════════════════════════════════════════════
-- (2026-12-24; plano aprovado pelo Nuno: docs/plano-troca-telemovel.md)
--
-- Uma linha por coisa: uma mudança da escala, um caso (SNC/RDP), um documento, os hotéis de um aeroporto, um evento do mês.
-- Quem escreve e lê é a app (data/userItems.js); as regras de juntar estão em data/itemsSync.js.
--
-- OS DIAS DE DOENÇA NÃO ENTRAM: são um dado de saúde (RGPD, art. 9.º). A app não os envia, e a tabela recusa-os.
--
-- CORRER no SQL Editor do painel do Supabase (uma vez). Correr outra vez não estraga nada.

-- 1. A tabela. Apagar a conta apaga estas linhas (on delete cascade).
create table if not exists public.user_items (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  kind        text        not null check (kind in ('rosterlog', 'claim', 'validity', 'hotel', 'ae_event')),
  item_id     text        not null check (char_length(item_id) between 1 and 80),
  data        jsonb       not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 65536),
  updated_at  timestamptz not null,                 -- a hora da mudança no telemóvel: entre dois, ganha a mais recente
  deleted     boolean     not null default false,   -- apagado: a linha fica, vazia, para os outros telemóveis saberem
  primary key (user_id, kind, item_id),
  constraint user_items_sem_doenca check (kind <> 'ae_event' or (item_id !~* 'sick' and coalesce(data->>'type', '') !~* 'sick')),
  constraint user_items_apagado_vazio check (not deleted or data = '{}'::jsonb)
);

-- 2. Cada pessoa só vê e só muda as suas linhas.
alter table public.user_items enable row level security;
drop policy if exists "user_items_own" on public.user_items;
create policy "user_items_own" on public.user_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 3. Quem não entrou na conta não chega à tabela; quem entrou lê, junta e muda. Apagar linhas a sério, só com a conta.
revoke all on public.user_items from anon, authenticated;
grant select, insert, update on public.user_items to authenticated;

-- 4. Confirmar: tem de dar uma linha com "t" (segurança ligada) e "1" (uma regra).
select c.relrowsecurity as seguranca_ligada, (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = 'user_items') as regras
from pg_class c where c.oid = 'public.user_items'::regclass;

-- Voltar atrás (apaga o que lá estiver; os telemóveis ficam com o que têm):
--   drop table public.user_items;
