-- ============================================================
-- MIGRAÇÃO: Campos completos do Recibo (modelo real da empresa)
-- ============================================================
-- Como aplicar: Supabase Dashboard > SQL Editor > colar este arquivo > Run
-- Esta migração ADICIONA colunas à tabela recibos já existente.
-- Pode ser executada mesmo que migracao_recibos.sql já tenha sido aplicada antes.
-- ============================================================

alter table public.recibos add column if not exists codigo text;
alter table public.recibos add column if not exists recebemos_de text default 'ALFETUR - ESCRITÓRIO';
alter table public.recibos add column if not exists comprador_nome text;
alter table public.recibos add column if not exists comprador_cnpj text;
alter table public.recibos add column if not exists comprador_ie text;
alter table public.recibos add column if not exists endereco text;
alter table public.recibos add column if not exists bairro text;
alter table public.recibos add column if not exists cidade text;
alter table public.recibos add column if not exists estado text default 'MG';
alter table public.recibos add column if not exists cep text;
alter table public.recibos add column if not exists descricao text default 'REQUISIÇÃO FAMA';
alter table public.recibos add column if not exists subtotal numeric;
alter table public.recibos add column if not exists desconto_valor numeric default 0;
alter table public.recibos add column if not exists desconto_percentual numeric default 0;
alter table public.recibos add column if not exists blocos_serie jsonb default '[]'::jsonb;
alter table public.recibos add column if not exists forma_pagamento text;
alter table public.recibos add column if not exists data_pagamento date;

comment on column public.recibos.blocos_serie is
  'Array de blocos de numeração: [{cart_inicial, cart_final, numero_inicial, numero_final, total_item}]. Permite múltiplos intervalos de série no mesmo recibo, com soma automática da quantidade.';
