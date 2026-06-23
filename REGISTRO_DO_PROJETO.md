# Sistema ALFETUR — Registro Completo do Projeto

Este documento resume toda a jornada de construção do sistema de gestão de funcionários
da ALFETUR (Alfenas Transportes e Turismo), do pedido inicial até o estado atual. Guarde
este arquivo como referência — ele explica o que existe, por que foi feito de determinado
jeito, e o que falta.

---

## 1. O que foi pedido originalmente

Um sistema web completo, interno (não público), com login, para gerenciar:
- Funcionários (cadastro completo, com dados pessoais, profissionais, CNH e documentos)
- Empresas / Unidades
- Relatórios (vários tipos, exportáveis em PDF/Excel/Word)
- Etiquetas para cartão de ponto (folha A4, 20 por página)
- Recibos (Passagens e Vale Transporte, com valores padrão)
- Importação e atualização automática de funcionários a partir de planilha do sistema antigo
- Backup, controle de vencimento de CNH, histórico de auditoria e segurança/LGPD

A identidade visual pedida: verde escuro e branco, menu lateral, dashboard moderno.

## 2. Decisões importantes tomadas ao longo do caminho

| Decisão | Por quê |
|---|---|
| Stack: React + Supabase + Vercel | Hospedagem gratuita real, sem precisar manter servidor próprio; Supabase já entrega banco de dados (PostgreSQL) e login seguro prontos |
| Login obrigatório desde a primeira tela | Sistema é interno — ninguém de fora acessa, mesmo o link sendo público na internet |
| Permissões por papel (Administrador / Usuário) | Exclusões (funcionários, unidades, recibos) restritas a Administrador, controlado tanto na tela quanto no banco de dados (Row Level Security) |
| Auditoria automática | Toda inclusão, alteração e exclusão de funcionário é registrada (quem, quando) por gatilhos no próprio banco, não dependendo de nenhuma tela lembrar de registrar isso |
| Geração de PDF/Excel/Word direto no navegador | Não precisa de servidor backend separado — tudo roda no mesmo site publicado no Vercel |
| Importação com pré-visualização e backup automático | Nenhuma planilha é aplicada sem o usuário ver antes o que vai mudar (Novo/Atualização/Erro linha por linha) |

## 3. Como o projeto evoluiu (linha do tempo resumida)

1. **Arquitetura e protótipo visual** — documento de arquitetura completo + protótipo navegável do Dashboard, para validar visual e fluxo antes de programar de verdade
2. **Ajustes visuais** — cores vivas para status (verde = ativo, vermelho = inativo), nome da empresa ALFETUR aplicado
3. **Cadastro de Funcionários completo** — todos os campos pedidos (pessoais, profissionais, CNH, documentos), organizados em abas
4. **Decisão de hospedagem** — Supabase (banco + login) + Vercel (site), por serem gratuitos e não exigirem manter servidor
5. **Sistema real construído módulo por módulo**: Dashboard → Funcionários → Empresas/Unidades → Auditoria → CNH → Backup → Relatórios → Etiquetas → Recibos → Importar/Exportar
6. **Referência visual NexusHR** — o usuário mostrou um protótipo próprio (feito na plataforma Base44, com dados reais da empresa) para inspirar ajustes finos de visual (cards do Dashboard) e confirmar a medida real das etiquetas (101,6mm × 25,4mm, que fecha em 2 colunas × 10 linhas por folha A4)
7. **Importação testada com arquivo real** — a lógica de mapeamento de colunas, conversão de datas e criação automática de cargos foi validada contra uma planilha real de funcionários da empresa

## 4. Estado atual — o que funciona

Todos os módulos do pedido original estão implementados e conectados a um banco de dados
real (não é mais protótipo/simulação):

- **Login** — e-mail/senha, recuperação de senha por e-mail
- **Painel de Gestão (Dashboard)** — busca em destaque, cards de Total/Ativos/Afastados-Férias/Desligados/Aniversariantes/CNH a vencer, aviso de CNH vencendo, atalhos
- **Funcionários** — cadastro completo (todos os campos pedidos), Adicionar/Editar/Excluir, ficha individual em PDF
- **Empresas/Unidades** — listar, adicionar, editar, excluir (com proteção contra exclusão se houver funcionários vinculados)
- **Relatórios** — Ativos, Desligados, Férias, Afastados, por Cargo, por Unidade, Aniversariantes, Unidades — todos com Visualizar/PDF/Excel/Word
- **Etiquetas** — seleção de funcionários, mês de referência, pré-visualização, PDF pronto para impressão em folha A4
- **Recibos** — Passagem (R$ 9,05) e Vale Transporte (R$ 3,90), cálculo automático, lista com filtros, PDF com espaço de assinatura
- **Importar/Exportar** — importação real de planilha (CSV/Excel) com mapeamento de colunas, pré-visualização (Novo/Atualização/Erro), backup automático antes de aplicar, criação automática de cargos novos; exportação em CSV/Excel/Word
- **CNH — Vencimentos** — painel com filtros de 30/60/90 dias e vencidas
- **Backup** — geração manual de backup em JSON
- **Auditoria** — histórico de todas as alterações, com filtro por tipo de ação

## 5. O que ainda falta ou ficou como limitação consciente

- **Restauração de backup a partir de um arquivo** não está disponível por botão — só a
  geração/download. Restaurar dados é uma operação de risco (pode sobrescrever informação
  real de pessoas) e foi deixada de fora de propósito, exigindo apoio técnico direto caso
  seja necessário.
- **Biblioteca de Excel (xlsx/SheetJS)** tem vulnerabilidades de segurança conhecidas nas
  versões disponíveis no npm; a correção oficial só é distribuída pelo site da SheetJS.
  Risco baixo no uso atual (só gerar planilhas a partir dos próprios dados), mas vale
  revisitar especialmente porque o sistema agora também *lê* planilhas externas (módulo
  de Importação). Ver instruções no `README.md` técnico, dentro da pasta do projeto.
- **Unificação de cargos com nomes diferentes** (ex: "MOTORISTA" vs "Motorista" escritos
  de formas diferentes na planilha antiga) não é automática — o sistema cria como cargos
  separados, e cabe a quem revisa a importação perceber e corrigir manualmente depois,
  se for o caso.

## 6. Onde encontrar cada coisa

- **Código completo do sistema**: arquivo `sistema-alfetur.zip`
  - `supabase/schema.sql` — cria todo o banco de dados do zero
  - `supabase/migracao_recibos.sql` — caso já tenha instalado uma versão anterior sem a tabela de recibos
  - `src/pages/` — cada tela do sistema, um arquivo por módulo
  - `README.md` (dentro do zip) — guia técnico de publicação, mais detalhado que este resumo
- **Guia de publicação ilustrado para quem não tem experiência técnica**: `Guia_Publicacao_Sistema_Alfetur.pdf`
- **Documento de arquitetura original** (planejamento antes de programar): `Arquitetura_Sistema_Gestao.docx`
- **Este resumo**: o arquivo que você está lendo agora

## 7. Glossário rápido (para quem não é da área técnica)

- **Supabase**: serviço gratuito que guarda os dados do sistema (funcionários, etc.) e
  cuida do login das pessoas.
- **Vercel**: serviço gratuito que publica o site na internet, gerando o link que a
  equipe usa para acessar.
- **Banco de dados**: onde as informações ficam guardadas de forma permanente e organizada.
- **RLS (Row Level Security)**: uma camada de segurança configurada direto no banco de
  dados, que impede uma pessoa sem permissão de ver ou alterar dados mesmo que tente
  contornar as telas do sistema.
- **Deploy / Publicar**: o ato de colocar o site no ar, acessível por um link.

---

*Documento gerado para fins de registro e continuidade do projeto. Para dúvidas sobre
qualquer parte específica, retome a conversa onde o sistema foi construído.*
