# Sistema ALFETUR — Gestão de Funcionários

Sistema interno de gestão de funcionários da ALFETUR (Alfenas Transportes e Turismo).
Construído com React + Supabase (banco de dados PostgreSQL + login).

Este documento é o passo a passo para colocar o sistema no ar, **gratuitamente**,
de forma que apenas pessoas autorizadas (você e sua equipe) consigam acessar.

---

## Visão geral do que você vai fazer

1. Criar uma conta gratuita no **Supabase** (banco de dados + login)
2. Colar o conteúdo de `supabase/schema.sql` no Supabase (cria todas as tabelas)
3. Criar uma conta gratuita no **Vercel** (hospedagem do site)
4. Conectar os dois e publicar
5. Cadastrar os e-mails da sua equipe

Tempo estimado: 20 a 30 minutos na primeira vez.

---

## Passo 1 — Criar o projeto no Supabase

1. Acesse **https://supabase.com** e crie uma conta gratuita (pode usar login do Google).
2. Clique em **"New project"**.
3. Dê um nome, ex: `alfetur-sistema`. Escolha uma senha forte para o banco (guarde-a, mas você não vai precisar dela no dia a dia).
4. Escolha a região mais próxima do Brasil (ex: South America - São Paulo, se disponível).
5. Aguarde alguns minutos enquanto o projeto é criado.

### 1.1 — Criar as tabelas do banco de dados

1. No menu lateral do Supabase, clique em **SQL Editor**.
2. Clique em **"New query"**.
3. Abra o arquivo `supabase/schema.sql` (está nesta pasta do projeto), copie todo o conteúdo e cole no editor.
4. Clique em **Run**. Isso cria todas as tabelas, regras de segurança e dados iniciais (cargos e unidades da ALFETUR).

### 1.2 — Pegar as chaves de conexão

1. No menu lateral, clique em **Project Settings** (ícone de engrenagem) → **API**.
2. Você vai ver dois valores importantes:
   - **Project URL** (algo como `https://xxxxxxxx.supabase.co`)
   - **anon public key** (uma chave longa)
3. Guarde os dois — vai precisar deles no Passo 3.

### 1.3 — Criar o primeiro usuário administrador

1. No menu lateral, clique em **Authentication** → **Users**.
2. Clique em **"Add user"** → **"Create new user"**.
3. Coloque o e-mail e uma senha temporária para o **primeiro administrador** (pode ser você mesmo).
4. Marque a opção de confirmar e-mail automaticamente, se aparecer essa opção.
5. Depois, vá em **SQL Editor** novamente e rode este comando para tornar esse usuário administrador
   (troque o e-mail pelo que você cadastrou):

```sql
update public.perfis
set papel = 'administrador'
where id = (select id from auth.users where email = 'seu-email@alfetur.com.br');
```

A partir daqui, qualquer pessoa nova que você cadastrar (Passo 5) entra como "Usuário" comum,
a não ser que você rode esse mesmo comando trocando o e-mail.

---

## Passo 2 — Preparar o projeto localmente (opcional, só se quiser testar antes)

Se você tiver Node.js instalado no seu computador:

```bash
npm install
cp .env.example .env.local
# edite .env.local e cole a URL e a chave do Passo 1.2
npm run dev
```

Isso abre o sistema em `http://localhost:5173` para você testar antes de publicar.
Se preferir, pode pular direto para o Passo 3 e publicar sem testar localmente.

---

## Passo 3 — Publicar no Vercel (gratuito)

### Opção A — Direto pelo GitHub (recomendado)

1. Crie uma conta gratuita em **https://github.com** (se ainda não tiver).
2. Crie um novo repositório (pode ser privado) e envie os arquivos deste projeto para lá.
   *(Se você não souber fazer isso, me avise — posso te dar o passo a passo de como subir os arquivos pelo site do GitHub, sem usar linha de comando.)*
3. Acesse **https://vercel.com** e crie uma conta gratuita (pode usar login do GitHub).
4. Clique em **"Add New..." → "Project"**.
5. Selecione o repositório que você acabou de criar.
6. Antes de clicar em "Deploy", abra a seção **"Environment Variables"** e adicione:
   - `VITE_SUPABASE_URL` → cole a Project URL do Passo 1.2
   - `VITE_SUPABASE_ANON_KEY` → cole a anon public key do Passo 1.2
7. Clique em **Deploy**. Em 1-2 minutos, o Vercel te dá um link, por exemplo:
   `https://alfetur-sistema.vercel.app`

Esse é o link que você vai compartilhar com seu chefe e sua equipe.

### Opção B — Upload manual (sem GitHub)

Se preferir não usar GitHub, o Vercel também aceita arrastar a pasta do projeto direto no
site deles (vercel.com → "Add New" → "Project" → opção de upload). O processo de variáveis
de ambiente (passo 6 acima) é o mesmo.

---

## Passo 4 — Testar o acesso

1. Abra o link que o Vercel te deu.
2. Você deve ver a tela de login da ALFETUR.
3. Entre com o e-mail/senha que você criou no Passo 1.3.
4. Você deve ver o Dashboard carregando os dados (vazio até você cadastrar funcionários).

---

## Passo 5 — Cadastrar sua equipe (seu chefe e outros usuários)

Para cada pessoa que vai acessar:

1. No Supabase, vá em **Authentication → Users → Add user → Create new user**.
2. Coloque o e-mail da pessoa e uma senha temporária.
3. Envie para ela o link do sistema + e-mail + senha temporária por um canal seguro
   (ex: WhatsApp, e não por e-mail aberto).
4. Oriente a pessoa a entrar e, se quiser, trocar a senha pela opção "Esqueci minha senha"
   na tela de login (isso envia um link de redefinição para o e-mail dela).

Por padrão, todo novo usuário entra como **"Usuário"** comum (pode ver, cadastrar e editar
funcionários, mas não excluir).

O sistema tem três níveis de acesso:

| Papel | Pode ver e imprimir/exportar | Pode cadastrar e editar | Pode excluir |
|---|---|---|---|
| **Administrador** | Sim | Sim | Sim |
| **Usuário** (padrão) | Sim | Sim | Não |
| **Visualizador** | Sim | Não | Não |

Para definir o papel de alguém, rode no SQL Editor do Supabase um dos comandos abaixo,
trocando o e-mail pelo da pessoa:

```sql
-- Tornar Administrador (acesso completo)
update public.perfis
set papel = 'administrador'
where id = (select id from auth.users where email = 'email-da-pessoa@exemplo.com');

-- Tornar Visualizador (só vê e imprime, não edita nem cadastra nada)
update public.perfis
set papel = 'visualizador'
where id = (select id from auth.users where email = 'email-da-pessoa@exemplo.com');
```

Se não rodar nenhum desses comandos, a pessoa fica automaticamente como "Usuário" comum.

---

## O que já funciona nesta versão

- Login com e-mail e senha, recuperação de senha por e-mail
- Painel de Gestão (Dashboard): busca em destaque, cards de Total / Ativos / Afastados-Férias /
  Desligados / Aniversariantes / CNH a Vencer, aviso de CNHs vencendo e atalhos rápidos
- Cadastro completo de Funcionários (todos os campos solicitados), com Adicionar / Editar / Excluir
  conectados ao banco de dados de verdade
- Empresas / Unidades: listar, adicionar, editar e excluir (exclusão bloqueada automaticamente
  se houver funcionários vinculados à unidade, para evitar perda de referência). Também serve
  como cadastro de **empresas clientes** (CNPJ, IE, endereço completo) — usado para preencher
  automaticamente o "Comprador" na tela de Recibos
- CNH — Vencimentos: painel dedicado com filtros de 30 / 60 / 90 dias e "já vencidas",
  com botão de impressão (usa a função de impressão do navegador)
- Backup: geração manual de um arquivo de backup (JSON) com todos os dados do sistema,
  para download imediato; mais orientação sobre o backup automático que o Supabase já mantém
  nos bastidores
- Relatórios: Funcionários Ativos, Desligados, em Férias, Afastados, por Cargo (lista cada
  funcionário agrupado e ordenado por cargo, não apenas a contagem), Aniversariantes do Mês
  e Unidades Cadastradas — todos com Visualizar, exportar PDF, Excel e Word
- Ficha Individual do Funcionário: botão "Ficha PDF" na lista de Funcionários, gera um PDF
  com todos os dados cadastrados em layout pronto para impressão e assinatura
- Etiquetas para Cartão de Ponto: seleção de funcionários ativos (individual ou em massa),
  mês de referência, pré-visualização e geração de PDF em folha A4 com 20 etiquetas
  (100mm × 25mm cada, 2 colunas × 10 linhas), sem margens adicionadas — alinhado para
  imprimir direto em folha adesiva já pré-cortada
- Recibos: emissão de Recibo de Passagem e Vale Transporte com o logo/cabeçalho real da
  ALFETUR no PDF, seguindo o layout do modelo físico da empresa (Recebemos de, Comprador
  com CNPJ/IE, endereço completo, Tipo/Descrição/Valores, Total por extenso, texto legal
  de Vale Transporte, forma de pagamento). Inclui: seleção de uma empresa/cliente já
  cadastrada para preencher os dados automaticamente; desconto em R$ e em % (sincronizados,
  editar um atualiza o outro); múltiplos blocos de número de série de vales/passagens
  (Cart. Inicial/Final, Número Inicial/Final), com soma automática da quantidade total;
  botão de Pré-visualização antes de salvar; lista com filtros por tipo, período e
  faixa de valor
- Configurações: tela para o Administrador atualizar os valores padrão de Passagem e
  Vale Transporte sempre que houver reajuste de preço, sem precisar alterar nenhum código
- Padronização visual: todos os PDFs gerados pelo sistema (relatórios, fichas, etiquetas,
  recibos) usam fonte Times New Roman de forma consistente. Isso também corrigiu um problema
  de exibição de nomes com acento (ex: "Otávio", "São Carlos") que apareciam quebrados na
  fonte padrão anterior. Os ícones do menu lateral foram substituídos por ícones vetoriais
  (lucide-react) para um visual mais elegante
- Importar / Exportar: importação real de planilha (.csv, .xlsx, .xls) com mapeamento de
  colunas, pré-visualização classificando cada linha como Novo / Atualização / Erro
  (por matrícula ou CPF), criação automática de cargos novos encontrados na planilha,
  backup automático antes de aplicar qualquer alteração, e relatório final de quantos
  registros foram criados/atualizados/com erro. Exportação de todos os funcionários em
  CSV, Excel ou Word com um clique
- Auditoria: tela de consulta ao histórico de inclusões, alterações e exclusões de funcionários,
  com filtro por tipo de ação e paginação
- Permissão de exclusão (funcionários, unidades e recibos) restrita a Administradores
- Histórico de auditoria automático (toda inclusão, alteração e exclusão de funcionário é
  registrada no banco, com data, hora e usuário responsável, antes mesmo de existir uma tela —
  a tela só passou a exibir o que já estava sendo gravado)

## Todos os módulos do briefing original estão implementados

A única pendência conhecida é a **restauração** de um backup a partir de um arquivo
(hoje só a geração/download está disponível) — restaurar dados é uma operação sensível
que ainda exige apoio técnico direto no banco, em vez de um botão na interface.

## Sobre a importação de planilha

Algumas observações práticas, baseadas em planilhas reais de sistemas antigos:

- O sistema detecta automaticamente se o arquivo usa `;`, `,` ou tabulação como separador
  (comum em CSVs exportados de Excel brasileiro).
- O mapeamento de colunas tenta adivinhar automaticamente a partir do nome da coluna
  (ex: "Mat." → Matrícula, "Dt.Admissão" → Data de admissão), mas sempre pode ser
  ajustado manualmente antes de avançar.
- Cargos que existem na planilha mas não existem no sistema são **criados automaticamente**
  durante a confirmação — vale revisar a lista de cargos depois da importação, caso a
  planilha tenha variações do mesmo cargo escritas de formas diferentes (ex: "MOTORISTA"
  e "Motorista" seriam tratados como cargos diferentes, já que a normalização de maiúsculas
  fica a critério de quem revisa a pré-visualização).
- Nomes são automaticamente capitalizados (primeira letra de cada palavra), preservando
  conectores como "de", "da", "dos" em minúsculas.

## Se você já instalou uma versão anterior do sistema

Se você já rodou o `schema.sql` antes (em uma instalação anterior), **não precisa rodar
tudo de novo** — execute apenas as migrações novas, na ordem abaixo, no SQL Editor do
Supabase. Cada uma só adiciona o que falta, sem apagar nada do que já existe:

1. `supabase/migracao_recibos.sql` — cria a tabela de recibos (se ainda não existir)
2. `supabase/migracao_recibos_completo.sql` — adiciona os campos completos do modelo
   real (Comprador, CNPJ, blocos de série, etc.)
3. `supabase/migracao_config_e_clientes.sql` — cria a tabela de Configurações (preços
   editáveis de Passagem/Vale Transporte) e adiciona campos de empresa cliente
   (CNPJ, IE, endereço) à tabela de Unidades
4. `supabase/migracao_papel_visualizador.sql` — cria o papel "Visualizador" (acesso
   somente leitura: vê e imprime tudo, mas não cadastra, edita ou exclui nada)

Se for uma instalação do zero, o `schema.sql` já vem atualizado com tudo — não precisa
rodar nenhuma dessas migrações separadamente.

## Aviso de segurança — biblioteca de Excel (xlsx)

A biblioteca usada para gerar arquivos Excel (`xlsx`, da SheetJS) tem vulnerabilidades
conhecidas (poluição de protótipo e negação de serviço) nas versões publicadas no npm,
e a própria SheetJS só distribui a correção pelo site oficial deles (não pelo npm).

No uso atual (gerar planilhas a partir de dados que já estão no nosso banco), o risco é baixo,
porque o sistema não está lendo arquivos enviados por outras pessoas. **Isso muda quando o
módulo de Importação de planilha for construído** — antes disso entrar em produção com
dados reais, é importante atualizar a biblioteca seguindo a documentação oficial:
https://docs.sheetjs.com/docs/getting-started/installation/nodejs

Se quem for publicar o sistema tiver acesso de rede ao `cdn.sheetjs.com` (este ambiente de
desenvolvimento não tinha), o comando recomendado pela própria SheetJS é:

```bash
npm install https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz
```

---

## Sobre custos

Os planos gratuitos do Supabase e do Vercel não pedem cartão de crédito para o uso básico
(o Supabase pode pedir cartão apenas como verificação de identidade em alguns casos, sem
cobrança automática). Para uma equipe de 3 a 10 pessoas e algumas centenas de funcionários,
o plano gratuito de ambos é suficiente. Se a empresa crescer muito além disso, pode ser
necessário migrar para um plano pago — mas isso é uma decisão para o futuro, não agora.

## Dúvidas durante a hospedagem

Se travar em qualquer passo (mensagem de erro, tela diferente do esperado, etc.), volte
nesta conversa e descreva o que está vendo — posso ajudar a resolver.
