-- ============================================================
-- MIGRAÇÃO: Papel "Visualizador" (acesso somente leitura)
-- ============================================================
-- Como aplicar: Supabase Dashboard > SQL Editor > colar este arquivo > Run
-- Pode ser aplicado mesmo que o schema.sql original já tenha sido executado antes.
--
-- Cria um terceiro papel de usuário, além de Administrador e Usuário:
--   - Visualizador: pode ver e imprimir/exportar tudo, mas não pode
--     cadastrar, editar ou excluir nada em nenhuma tela.
-- ============================================================

-- 1) Permite o novo valor 'visualizador' no campo papel
alter table public.perfis drop constraint if exists perfis_papel_check;
alter table public.perfis add constraint perfis_papel_check
  check (papel in ('administrador', 'usuario', 'visualizador'));

-- 2) Funções auxiliares
create or replace function public.is_visualizador()
returns boolean as $$
  select exists (
    select 1 from public.perfis
    where id = auth.uid() and papel = 'visualizador' and ativo = true
  );
$$ language sql security definer stable;

create or replace function public.pode_editar()
returns boolean as $$
  select auth.role() = 'authenticated' and not public.is_visualizador();
$$ language sql security definer stable;

-- 3) Substitui as policies de insert/update de funcionarios, importacoes e recibos
--    para usar pode_editar() em vez de simplesmente "autenticado"

drop policy if exists "logados criam funcionarios" on public.funcionarios;
drop policy if exists "logados atualizam funcionarios" on public.funcionarios;
create policy "nao visualizador cria funcionarios" on public.funcionarios
  for insert with check (public.pode_editar());
create policy "nao visualizador atualiza funcionarios" on public.funcionarios
  for update using (public.pode_editar());

drop policy if exists "logados criam importacoes" on public.importacoes;
create policy "nao visualizador cria importacoes" on public.importacoes
  for insert with check (public.pode_editar());

drop policy if exists "logados criam recibos" on public.recibos;
drop policy if exists "logados atualizam recibos" on public.recibos;
create policy "nao visualizador cria recibos" on public.recibos
  for insert with check (public.pode_editar());
create policy "nao visualizador atualiza recibos" on public.recibos
  for update using (public.pode_editar());

-- Observação: as tabelas unidades, cargos, avisos e configuracoes já eram
-- restritas a "só admin edita", então um Visualizador automaticamente já
-- não consegue alterá-las — nenhuma mudança necessária nessas tabelas.
