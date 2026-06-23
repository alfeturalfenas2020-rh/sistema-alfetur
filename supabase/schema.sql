-- ============================================================
-- SISTEMA ALFETUR — Schema do Banco de Dados (Supabase / PostgreSQL)
-- ============================================================
-- Como aplicar: Supabase Dashboard > SQL Editor > colar este arquivo > Run
-- ============================================================

-- Extensão para gerar UUIDs
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- TABELA: perfis (vincula usuários de login do Supabase Auth a um papel no sistema)
-- ------------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome_completo text not null,
  papel text not null default 'usuario' check (papel in ('administrador', 'usuario', 'visualizador')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- ------------------------------------------------------------
-- TABELA: unidades (filiais/garagens da ALFETUR e também empresas clientes,
-- usadas para preencher automaticamente o "Comprador" dos Recibos)
-- ------------------------------------------------------------
create table if not exists public.unidades (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  cnpj text,
  ie text,
  endereco text,
  bairro text,
  cidade text,
  estado text default 'MG',
  cep text,
  criado_em timestamptz not null default now()
);

-- ------------------------------------------------------------
-- TABELA: cargos
-- ------------------------------------------------------------
create table if not exists public.cargos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  criado_em timestamptz not null default now()
);

-- ------------------------------------------------------------
-- TABELA: funcionarios (núcleo do sistema)
-- ------------------------------------------------------------
create table if not exists public.funcionarios (
  id uuid primary key default gen_random_uuid(),

  -- Dados pessoais
  matricula text not null unique,
  nome_completo text not null,
  nome_cracha text,
  cpf text unique,
  rg text,
  pis text,
  data_nascimento date,
  sexo text check (sexo in ('Masculino', 'Feminino', 'Outro')),
  estado_civil text,
  endereco text,
  telefone text,
  email text,
  nome_pai text,
  nome_mae text,

  -- Dados profissionais
  cargo_id uuid references public.cargos(id),
  unidade_id uuid references public.unidades(id),
  escala text,
  data_admissao date,
  data_desligamento date,
  status text not null default 'Ativo' check (status in ('Ativo', 'Desligado', 'Férias', 'Afastado')),

  -- CNH
  cnh_numero text,
  cnh_categoria text,
  cnh_emissao date,
  cnh_validade date,

  -- Documentos / observações
  ctps text,
  observacoes text,

  -- Auditoria
  criado_em timestamptz not null default now(),
  criado_por uuid references auth.users(id),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users(id)
);

create index if not exists idx_funcionarios_status on public.funcionarios(status);
create index if not exists idx_funcionarios_nome on public.funcionarios(nome_completo);
create index if not exists idx_funcionarios_cnh_validade on public.funcionarios(cnh_validade);

-- ------------------------------------------------------------
-- TABELA: auditoria (histórico de inclusões, alterações, exclusões)
-- ------------------------------------------------------------
create table if not exists public.auditoria (
  id uuid primary key default gen_random_uuid(),
  tabela text not null,
  registro_id uuid,
  acao text not null check (acao in ('INSERT', 'UPDATE', 'DELETE')),
  campo_alterado text,
  valor_antigo text,
  valor_novo text,
  usuario_id uuid references auth.users(id),
  criado_em timestamptz not null default now()
);

create index if not exists idx_auditoria_registro on public.auditoria(tabela, registro_id);

-- ------------------------------------------------------------
-- TABELA: avisos administrativos (dashboard)
-- ------------------------------------------------------------
create table if not exists public.avisos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  texto text not null,
  criado_por uuid references auth.users(id),
  criado_em timestamptz not null default now()
);

-- ------------------------------------------------------------
-- TABELA: importacoes (histórico de planilhas importadas)
-- ------------------------------------------------------------
create table if not exists public.importacoes (
  id uuid primary key default gen_random_uuid(),
  nome_arquivo text,
  total_linhas integer default 0,
  total_criados integer default 0,
  total_atualizados integer default 0,
  total_erros integer default 0,
  detalhe_erros jsonb,
  usuario_id uuid references auth.users(id),
  criado_em timestamptz not null default now()
);

-- ------------------------------------------------------------
-- TABELA: configuracoes (valores editáveis do sistema, ex: preço padrão
-- de Passagem e Vale Transporte, para reajustes sem precisar alterar código)
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- TABELA: recibos (Passagens e Vale Transporte)
-- ------------------------------------------------------------
create table if not exists public.recibos (
  id uuid primary key default gen_random_uuid(),
  numero serial,
  codigo text,

  tipo text not null check (tipo in ('Passagem', 'Vale Transporte')),

  recebemos_de text default 'ALFETUR - ESCRITÓRIO',

  cliente_nome text not null,
  cliente_cpf text,
  cliente_telefone text,

  comprador_nome text,
  comprador_cnpj text,
  comprador_ie text,
  endereco text,
  bairro text,
  cidade text,
  estado text default 'MG',
  cep text,

  descricao text default 'REQUISIÇÃO FAMA',
  quantidade numeric not null default 1,
  valor_unitario numeric not null,
  subtotal numeric,
  desconto_valor numeric default 0,
  desconto_percentual numeric default 0,
  valor_total numeric not null,

  numero_inicial text,
  numero_final text,
  blocos_serie jsonb default '[]'::jsonb,
  observacoes text,

  forma_pagamento text,
  data_compra date not null default current_date,
  data_recebimento date,
  data_pagamento date,

  criado_em timestamptz not null default now(),
  criado_por uuid references auth.users(id)
);

comment on column public.recibos.blocos_serie is
  'Array de blocos de numeração: [{cart_inicial, cart_final, numero_inicial, numero_final, total_item}]. Permite múltiplos intervalos de série no mesmo recibo, com soma automática da quantidade.';

create index if not exists idx_recibos_tipo on public.recibos(tipo);
create index if not exists idx_recibos_data on public.recibos(data_compra);
create index if not exists idx_recibos_cliente on public.recibos(cliente_nome);

-- ============================================================
-- TRIGGER: atualizar campo atualizado_em automaticamente
-- ============================================================
create or replace function public.trigger_set_atualizado_em()
returns trigger as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_atualizado_em on public.funcionarios;
create trigger set_atualizado_em
  before update on public.funcionarios
  for each row execute function public.trigger_set_atualizado_em();

-- ============================================================
-- TRIGGER: registrar automaticamente em auditoria
-- ============================================================
create or replace function public.trigger_auditoria_funcionarios()
returns trigger as $$
begin
  if (tg_op = 'INSERT') then
    insert into public.auditoria(tabela, registro_id, acao, usuario_id)
    values ('funcionarios', new.id, 'INSERT', new.criado_por);
    return new;
  elsif (tg_op = 'UPDATE') then
    insert into public.auditoria(tabela, registro_id, acao, usuario_id)
    values ('funcionarios', new.id, 'UPDATE', new.atualizado_por);
    return new;
  elsif (tg_op = 'DELETE') then
    insert into public.auditoria(tabela, registro_id, acao, usuario_id)
    values ('funcionarios', old.id, 'DELETE', auth.uid());
    return old;
  end if;
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists auditoria_funcionarios on public.funcionarios;
create trigger auditoria_funcionarios
  after insert or update or delete on public.funcionarios
  for each row execute function public.trigger_auditoria_funcionarios();

-- ============================================================
-- SEGURANÇA: Row Level Security (RLS)
-- Regra geral: só usuários autenticados (logados) podem acessar.
-- Exclusão de funcionários é restrita a administradores.
-- ============================================================

alter table public.perfis enable row level security;
alter table public.unidades enable row level security;
alter table public.cargos enable row level security;
alter table public.funcionarios enable row level security;
alter table public.auditoria enable row level security;
alter table public.avisos enable row level security;
alter table public.importacoes enable row level security;
alter table public.recibos enable row level security;
alter table public.configuracoes enable row level security;

-- Função auxiliar: verifica se o usuário logado é administrador
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.perfis
    where id = auth.uid() and papel = 'administrador' and ativo = true
  );
$$ language sql security definer stable;

-- Função auxiliar: verifica se o usuário logado é "Visualizador"
-- (papel somente leitura: vê e imprime tudo, não pode cadastrar/editar/excluir nada)
create or replace function public.is_visualizador()
returns boolean as $$
  select exists (
    select 1 from public.perfis
    where id = auth.uid() and papel = 'visualizador' and ativo = true
  );
$$ language sql security definer stable;

-- Função auxiliar: usuário logado pode criar/editar dados (qualquer papel exceto Visualizador)
create or replace function public.pode_editar()
returns boolean as $$
  select auth.role() = 'authenticated' and not public.is_visualizador();
$$ language sql security definer stable;

-- perfis: cada usuário vê o próprio perfil; admin vê todos
create policy "ver proprio perfil ou admin ve todos" on public.perfis
  for select using (auth.uid() = id or public.is_admin());
create policy "admin gerencia perfis" on public.perfis
  for all using (public.is_admin());

-- unidades / cargos: qualquer usuário logado pode ler; só admin edita
create policy "logados leem unidades" on public.unidades
  for select using (auth.role() = 'authenticated');
create policy "admin gerencia unidades" on public.unidades
  for insert with check (public.is_admin());
create policy "admin atualiza unidades" on public.unidades
  for update using (public.is_admin());
create policy "admin exclui unidades" on public.unidades
  for delete using (public.is_admin());

create policy "logados leem cargos" on public.cargos
  for select using (auth.role() = 'authenticated');
create policy "admin gerencia cargos" on public.cargos
  for insert with check (public.is_admin());
create policy "admin atualiza cargos" on public.cargos
  for update using (public.is_admin());
create policy "admin exclui cargos" on public.cargos
  for delete using (public.is_admin());

-- funcionarios: qualquer logado lê; só quem não é Visualizador cria/edita; só admin exclui
create policy "logados leem funcionarios" on public.funcionarios
  for select using (auth.role() = 'authenticated');
create policy "nao visualizador cria funcionarios" on public.funcionarios
  for insert with check (public.pode_editar());
create policy "nao visualizador atualiza funcionarios" on public.funcionarios
  for update using (public.pode_editar());
create policy "admin exclui funcionarios" on public.funcionarios
  for delete using (public.is_admin());

-- auditoria: qualquer logado lê; ninguém edita/exclui manualmente (só os triggers gravam)
create policy "logados leem auditoria" on public.auditoria
  for select using (auth.role() = 'authenticated');

-- avisos: qualquer logado lê; só admin cria/edita/exclui
create policy "logados leem avisos" on public.avisos
  for select using (auth.role() = 'authenticated');
create policy "admin gerencia avisos" on public.avisos
  for insert with check (public.is_admin());
create policy "admin atualiza avisos" on public.avisos
  for update using (public.is_admin());
create policy "admin exclui avisos" on public.avisos
  for delete using (public.is_admin());

-- importacoes: qualquer logado lê; só quem não é Visualizador cria; ninguém exclui
create policy "logados leem importacoes" on public.importacoes
  for select using (auth.role() = 'authenticated');
create policy "nao visualizador cria importacoes" on public.importacoes
  for insert with check (public.pode_editar());

-- recibos: qualquer logado lê; só quem não é Visualizador cria/edita; só admin exclui
create policy "logados leem recibos" on public.recibos
  for select using (auth.role() = 'authenticated');
create policy "nao visualizador cria recibos" on public.recibos
  for insert with check (public.pode_editar());
create policy "nao visualizador atualiza recibos" on public.recibos
  for update using (public.pode_editar());
create policy "admin exclui recibos" on public.recibos
  for delete using (public.is_admin());

-- configuracoes: qualquer logado lê; só admin atualiza
create policy "logados leem configuracoes" on public.configuracoes
  for select using (auth.role() = 'authenticated');
create policy "admin atualiza configuracoes" on public.configuracoes
  for update using (public.is_admin());
create policy "admin insere configuracoes" on public.configuracoes
  for insert with check (public.is_admin());

-- ============================================================
-- TRIGGER: criar perfil automaticamente quando um novo usuário se cadastra
-- (o primeiro usuário criado deve ser promovido a administrador manualmente,
--  ver instruções no README de implantação)
-- ============================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.perfis (id, nome_completo, papel)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome_completo', new.email), 'usuario');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- DADOS INICIAIS (seed): unidades e cargos da ALFETUR
-- ============================================================
insert into public.unidades (nome) values
  ('Garagem Central — Alfenas'),
  ('Filial Poços de Caldas'),
  ('Filial Varginha')
on conflict (nome) do nothing;

insert into public.cargos (nome) values
  ('Motorista'),
  ('Guia de Turismo'),
  ('Auxiliar Administrativo'),
  ('Mecânico'),
  ('Supervisor de Frota')
on conflict (nome) do nothing;
