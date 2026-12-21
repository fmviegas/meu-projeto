# __PROJECT_NAME__

Monorepo fullstack com **Next.js** no frontend e **NestJS** no backend, organizado com Turborepo e npm workspaces.

## Como rodar

Você precisa do Node.js e do npm. As versões exigidas estão em `engines` e `devEngines`, no `package.json`.

Na primeira vez, instale as dependências e crie os arquivos `.env`, que não vão para o git:

```bash
npm install
cp apps/frontend/.env.example apps/frontend/.env
cp apps/backend/.env.example apps/backend/.env
```

Depois, sempre a partir desta pasta:

```bash
npm run dev
```

O comando sobe os dois apps juntos. Para parar, use `Ctrl+C`.

| App | Endereço |
|---|---|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:4000 |

## Estrutura

```
apps/
├── frontend/            Next.js (App Router, TypeScript, Tailwind)
└── backend/             NestJS (configuração pelo .env, CORS ligado)
modules/                 módulos de negócio, um pacote por pasta (criada com o primeiro módulo)
packages/
├── ui/                  componentes React compartilhados
├── eslint-config/       configuração de ESLint compartilhada
└── typescript-config/   tsconfig compartilhado
```

## Variáveis de ambiente

| Arquivo | Variável | Para que serve |
|---|---|---|
| `apps/frontend/.env` | `NEXT_PUBLIC_API_URL` | Endereço do backend. Fica visível no navegador: não guarde segredos aqui. |
| `apps/backend/.env` | `PORT` | Porta do backend. |

Ao criar uma variável, acrescente-a também ao `.env.example` do mesmo app.

## Comandos

Todos rodam na raiz do projeto.

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe o frontend e o backend, recarregando a cada alteração |
| `npm run build` | Build de todos os pacotes |
| `npm run lint` | Lint de todos os pacotes |
| `npm run check-types` | Checagem de tipos |
| `npm run format` | Formata o código com o Prettier |
| `npm test -w apps/backend` | Testes unitários do backend |
| `npm run test:e2e -w apps/backend` | Testes de ponta a ponta do backend |

## Módulos

Cada módulo de negócio tem duas partes:

- **`modules/<nome>`**: o pacote `__NAMESPACE__/<nome>`, que o frontend e o backend podem importar.
- **`apps/backend/src/modules/<nome>`**: o módulo NestJS, com o endpoint `GET /<nome>`.

Para criar um, use a skill `config-new-module` no Claude Code:

```
cria o módulo billing com o namespace __NAMESPACE__
```

Depois de alterar o código de um pacote em `modules/`, rode `npm run build` para os apps enxergarem a mudança. Para rodar os testes dele, use `npm test -w __NAMESPACE__/<nome>`.
