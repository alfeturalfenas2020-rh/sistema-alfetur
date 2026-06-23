-- ============================================================
-- MIGRAÇÃO: Configurações (preços editáveis) + Empresas clientes
-- ============================================================
-- Como aplicar: Supabase Dashboard > SQL Editor > colar este arquivo > Run
-- Pode ser aplicado mesmo que o schema.sql original já tenha sido executado antes.
-- Esta migração só ADICIONA — nada é removido ou apagado.
-- ============================================================

-- 1) Tabela de configurações: valores editáveis do sistema (preço de Passagem
--    e Vale Transporte), para reajustes futuros sem precisar alterar código.
create table if not exists public.configuracoes (
  chave text primary key,
  valor numeric not null,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users(id)
);

insert into public.configuracoes (chave, valor) values
  ('valor_passagem', 9.05),
  ('valor_vale_transporte', 3.90)
on conflict (chave) do nothing;

alter table public.configuracoes enable row level security;

create policy "logados leem configuracoes" on public.configuracoes
  for select using (auth.role() = 'authenticated');
create policy "admin atualiza configuracoes" on public.configuracoes
  for update using (public.is_admin());
create policy "admin insere configuracoes" on public.configuracoes
  for insert with check (public.is_admin());

-- 2) Campos novos em "unidades", para que a mesma tela também sirva como
--    cadastro de empresas clientes (preenchimento automático do Comprador
--    nos Recibos).
alter table public.unidades add column if not exists cnpj text;
alter table public.unidades add column if not exists ie text;
alter table public.unidades add column if not exists endereco text;
alter table public.unidades add column if not exists bairro text;
alter table public.unidades add column if not exists cidade text;
alter table public.unidades add column if not exists estado text default 'MG';
alter table public.unidades add column if not exists cep text;
