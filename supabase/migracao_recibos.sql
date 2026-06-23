-- ============================================================
-- MIGRAÇÃO: Módulo de Recibos
-- ============================================================
-- Como aplicar: Supabase Dashboard > SQL Editor > colar este arquivo > Run
-- (Pode ser aplicado mesmo que o schema.sql original já tenha sido executado antes.)
-- ============================================================

create table if not exists public.recibos (
  id uuid primary key default gen_random_uuid(),
  numero serial,

  tipo text not null check (tipo in ('Passagem', 'Vale Transporte')),

  -- Dados do cliente
  cliente_nome text not null,
  cliente_cpf text,
  cliente_telefone text,

  -- Detalhes do recibo
  quantidade numeric not null default 1,
  valor_unitario numeric not null,
  valor_total numeric not null,
  numero_inicial text, -- usado em Passagens
  numero_final text,   -- usado em Passagens
  observacoes text,

  -- Datas
  data_compra date not null default current_date,
  data_recebimento date,

  -- Auditoria
  criado_em timestamptz not null default now(),
  criado_por uuid references auth.users(id)
);

create index if not exists idx_recibos_tipo on public.recibos(tipo);
create index if not exists idx_recibos_data on public.recibos(data_compra);
create index if not exists idx_recibos_cliente on public.recibos(cliente_nome);

alter table public.recibos enable row level security;

create policy "logados leem recibos" on public.recibos
  for select using (auth.role() = 'authenticated');
create policy "logados criam recibos" on public.recibos
  for insert with check (auth.role() = 'authenticated');
create policy "logados atualizam recibos" on public.recibos
  for update using (auth.role() = 'authenticated');
create policy "admin exclui recibos" on public.recibos
  for delete using (public.is_admin());
