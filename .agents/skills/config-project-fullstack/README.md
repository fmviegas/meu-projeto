# config-project-fullstack

Skill que cria **do zero** um monorepo fullstack com:

| App | Tecnologia | Porta | Pasta |
|---|---|---|---|
| Frontend | Next.js (App Router, TypeScript, Tailwind, `src/`) | 3000 | `apps/frontend` |
| Backend | NestJS + `@nestjs/config` + CORS | 4000 | `apps/backend` |

O monorepo usa **Turborepo** com **npm workspaces**. O backend lê a porta do `.env`. Se você informar um namespace (ex.: `@empresa`), todos os pacotes passam a usá-lo.

Todo o trabalho é feito por um único script determinístico (`scripts/setup-project.mjs`), que executa sempre os mesmos passos, na mesma ordem. No final, ele **verifica de verdade** se o projeto funciona.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, os dois são atualizados juntos. Veja o [Histórico de mudanças](#histórico-de-mudanças).

---

## Pré-requisitos

- **Node.js 20 ou superior** e **npm**. A skill foi testada com Node 26.12 e npm 11.20.
- **Internet**: os geradores (`create-turbo`, `create-next-app`, `@nestjs/cli`) são baixados na hora.
- **Portas 3000 e 4000 livres**, usadas na verificação final. Se outro projeto estiver rodando `npm run dev`, pare-o antes ou use `--skip-verify`.
- A skill instala o **Nest CLI globalmente** (`npm i -g @nestjs/cli`), como no passo a passo original.

---

## Como usar

### 1. Pedindo ao Claude (recomendado)

Basta escrever, em português mesmo, numa sessão do Claude Code aberta em `D:\Projetos\novo-projeto`:

```
cria um projeto fullstack chamado loja-online com namespace @loja
```

Ou chame a skill pelo nome:

```
/config-project-fullstack loja-online com namespace @loja
```

O Claude roda o script, acompanha as 13 etapas e mostra o resultado. Antes de rodar, ele confere se a pasta já existe e se as portas estão livres. Se encontrar um problema, ele pergunta o que fazer: nunca apaga uma pasta existente nem encerra um processo seu sem pedir.

### 2. Rodando o script direto no terminal

Na pasta onde o projeto deve ser criado:

```bash
node .agents/skills/config-project-fullstack/scripts/setup-project.mjs --name loja-online --namespace @loja
```

### Opções

| Opção | Padrão | O que faz |
|---|---|---|
| `--name` | `meu-projeto` | Nome da pasta e do pacote raiz. Só letras minúsculas, números, `.`, `_` ou `-`. |
| `--namespace` | nenhum | Escopo npm aplicado a **todos** os pacotes no final. `loja` vira `@loja`. |
| `--dir` | pasta atual | Pasta-mãe onde `<name>/` será criada. |
| `--skip-verify` | desligado | Pula a verificação final (lint, tipos, testes, `.env` e servidores). O projeto é criado, mas **não é testado**. |
| `--help` | — | Mostra o uso. |

> O nome padrão `meu-projeto` já existe nesta pasta. Para criar outro projeto, informe sempre um `--name` diferente.

### Exemplos

```bash
# projeto com namespace: pacotes @loja/frontend, @loja/backend, @loja/ui ...
node .agents/skills/config-project-fullstack/scripts/setup-project.mjs --name loja-online --namespace @loja

# sem namespace: pacotes frontend, backend, @repo/ui ...
node .agents/skills/config-project-fullstack/scripts/setup-project.mjs --name painel-admin

# criar em outra pasta
node .agents/skills/config-project-fullstack/scripts/setup-project.mjs --name api-teste --dir D:/Projetos
```

A criação leva **alguns minutos**: ela instala as dependências pela internet e a primeira compilação do Next.js demora.

---

## O que é criado

```
<nome>/
├── apps/
│   ├── frontend/          Next.js: porta 3000
│   │   ├── .env           NEXT_PUBLIC_API_URL=http://localhost:4000
│   │   └── .env.example   (mesmo conteúdo, vai para o git)
│   └── backend/           NestJS: porta 4000
│       ├── .env           PORT=4000
│       ├── .env.example   (mesmo conteúdo, vai para o git)
│       └── src/
│           ├── app.module.ts   ConfigModule.forRoot({ isGlobal: true })
│           └── main.ts         enableCors() + process.env.PORT ?? 4000
├── packages/
│   ├── ui/                componentes React compartilhados
│   ├── eslint-config/     config de ESLint compartilhada
│   └── typescript-config/ tsconfig compartilhado
├── README.md              como rodar, estrutura, comandos e módulos
├── package.json           scripts do turbo: dev, build, lint, check-types
└── turbo.json
```

Os arquivos `.env` ficam **fora do git**, e os `.env.example` **entram no git**.

---

## Depois de criado

### Rodar

```bash
cd <nome>
npm run dev
```

Esse comando sobe os dois apps juntos:
- frontend: http://localhost:3000
- backend: http://localhost:4000 (responde `Hello World!`)

Para parar, use `Ctrl+C`.

> O `npm run dev` precisa ser executado **dentro da pasta do projeto**. Ele não cria projeto e não aceita o nome do projeto como argumento. De fora da pasta, use `npm --prefix <nome> run dev`.

### Testar

Na raiz do projeto:

```bash
npm run lint           # lint de todos os pacotes
npm run check-types    # checagem de tipos
npm run build          # build de todos os pacotes
```

No backend:

```bash
cd apps/backend
npm test               # testes unitários (Vitest)
npm run test:e2e       # teste de ponta a ponta
npm run test:watch     # roda de novo a cada alteração
npm run test:cov       # com relatório de cobertura
```

Para conferir o backend e o CORS manualmente, com o `npm run dev` rodando:

```bash
curl http://localhost:4000
curl -i -H "Origin: http://localhost:3000" http://localhost:4000   # deve mostrar Access-Control-Allow-Origin: *
```

O frontend ainda **não tem testes** (o `create-next-app` não cria testes) e ainda **não chama o backend**. A URL da API já está em `apps/frontend/.env` (`NEXT_PUBLIC_API_URL`).

### Criar módulos

O projeto nasce sem módulos de negócio. Para criar o primeiro, use a skill [`config-new-module`](../config-new-module/README.md):

```
cria o módulo auth com o namespace @loja
```

---

## As 13 etapas do script

| # | Etapa |
|---|---|
| 1 | Verificação inicial: Node ≥ 20, npm, pasta de destino **não** existe, nome e namespace válidos, portas livres |
| 2 | `npx create-turbo@latest <nome> -m npm` |
| 3 | Apaga os apps de exemplo em `apps/` (só dentro de `apps/`) |
| 4 | `npx create-next-app@latest frontend --yes --src-dir --use-npm` |
| 5 | `npm i -g @nestjs/cli` |
| 6 | `nest new backend -g -p npm` |
| 7 | `npm install @nestjs/config` no backend |
| 8 | Escreve `app.module.ts`, `main.ts` e o script `"dev": "nest start --watch"` |
| 9 | Cria `.env.example` e `.env` nos dois apps, escreve o `README.md` do projeto e ajusta os `.gitignore` |
| 10 | `npm install` na raiz (lockfile único para o monorepo) |
| 11 | Troca o namespace de todos os pacotes (só se `--namespace` for informado) |
| 12 | Confere o conteúdo de todos os arquivos e, se houver git, o que é ignorado |
| 13 | Verificação final: lint, check-types, testes do backend, leitura do `.env`, servidores respondendo em 3000 e 4000 com CORS |

O resultado é uma de duas mensagens:
- `SUCCESS: <pasta>`: o projeto foi criado **e** verificado.
- `FAILED at step N/13: <motivo>`: algo falhou. Veja a próxima seção.

---

## Quando algo dá errado

| Mensagem | O que significa | O que fazer |
|---|---|---|
| `Target already exists` | A pasta já existe. Nada foi criado nem alterado. | Use outro `--name`. |
| `Port 3000 is already in use` | Outro processo (provavelmente um `npm run dev`) está usando a porta. | Pare esse processo ou use `--skip-verify`. |
| `Invalid --name` / `Invalid --namespace` | O nome tem maiúsculas, espaços ou caracteres inválidos. | Ex.: `--name loja-online`, `--namespace @loja`. |
| `FAILED at step N/13` (N > 1) | Uma etapa falhou no meio. A pasta fica criada pela metade, para você investigar. | Leia o motivo, apague **só essa pasta recém-criada** e rode de novo. O script nunca sobrescreve. |

---

## Ajustes que a skill faz além do passo a passo original

As versões atuais dos geradores trouxeram problemas que o passo a passo original não previa. A skill corrige cada um deles automaticamente:

| Problema | Causa | Correção aplicada |
|---|---|---|
| `nest build` falha com `TS2307: Cannot find module './app.controller'` | O Nest CLI 12 gera um projeto **ESM**, que exige `.js` nos imports | Imports relativos com `.js` (`'./app.module.js'`) quando o projeto é ESM |
| Lint do backend falha (`no-floating-promises`) | `bootstrap();` deixa uma promise sem tratamento | `main.ts` termina com `void bootstrap();` |
| Lint do frontend quebra (`reading 'Intrinsic'`) | O Turborepo coloca o TypeScript 7 na raiz, e o lint do Next precisa do TypeScript 5 | O TypeScript da raiz passa a ser o mesmo do frontend (`^5`) |
| `.env.example` do frontend fica fora do git | O `.gitignore` do Next tem a regra `.env*` | Adiciona `!.env.example` |
| `tsconfig.build.tsbuildinfo` entra no git | O `nest new -g` não cria `.gitignore` | Adiciona `*.tsbuildinfo` ao `.gitignore` da raiz |
| O README do projeto fala dos apps `docs` e `web`, que não existem | O `create-turbo` cria um README sobre os apps de exemplo, que a skill apaga | Escreve um README próprio, a partir de `assets/README.md`, com o nome e o namespace do projeto |
| O frontend sobe na porta errada | O `next dev` usa a variável `PORT` se ela existir no terminal | O script remove `PORT` do ambiente dos processos que inicia |

> Os geradores usam `@latest`. O **processo** é sempre o mesmo, mas cada projeto novo recebe as versões mais recentes do Next, do Nest e do Turbo. Se uma versão futura quebrar algo, a verificação final (etapa 13) falha e mostra o erro, em vez de entregar um projeto quebrado.

---

## Onde a skill fica

```
.agents/skills/config-project-fullstack/   ← fonte (vai para o git)
├── README.md                              ← este arquivo
├── SKILL.md                               ← instruções para o Claude
├── assets/README.md                       ← modelo do README de cada projeto criado
└── scripts/setup-project.mjs              ← o script

.claude/skills/config-project-fullstack    ← link (junction) para a pasta acima
```

O Claude Code só encontra skills em `.claude/skills`, por isso existe o link. Ele é uma *junction* do Windows: fica **fora do git** (está no `.gitignore`) e guarda o caminho completo. Se você mover ou clonar o projeto, recrie o link no PowerShell, a partir da raiz do repositório:

```powershell
New-Item -ItemType Junction -Path .claude\skills\config-project-fullstack -Target "$PWD\.agents\skills\config-project-fullstack"
```

---

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-19 | `f485157` | Criação da skill: script determinístico com as 13 etapas, troca de namespace e verificação final. Tratamento do projeto ESM do Nest 12 (imports com `.js`). |
| 2026-12-19 | `f46a692` | Ajustes de `.gitignore`: `!.env.example` no frontend, `*.tsbuildinfo` na raiz e conferência via `git check-ignore`. |
| 2026-12-19 | `6b29966` | Lint passando: `void bootstrap();` e TypeScript da raiz igual ao do frontend. A verificação final passou a rodar lint, check-types e testes do backend. |
| 2026-12-19 | `fea0b52` | Nome padrão alterado de `projeto-exemplo` para `meu-projeto`. |
| 2026-12-19 | `cacadd5` | Mais segurança: pede outro nome se a pasta já existe (nunca oferece apagar), pergunta antes de parar processos nas portas 3000/4000 e avisa quando a verificação foi pulada. |
| 2026-12-19 | `81197fd` | Criação deste README. O `SKILL.md` passa a exigir que toda mudança na skill atualize este arquivo. |
| 2026-12-20 | `(este commit)` | Cada projeto passa a ter um README próprio (`assets/README.md`), no lugar do modelo do Turborepo. Este arquivo indica a skill `config-new-module` para criar módulos. |
