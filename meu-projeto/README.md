# meu-projeto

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
| Frontend: status dos módulos | http://localhost:3000 |
| Backend | http://localhost:4000 |

## Estrutura

```
apps/
├── frontend/            Next.js (App Router, TypeScript, Tailwind)
└── backend/             NestJS (configuração pelo .env, CORS ligado)
modules/                 módulos de negócio, um pacote por pasta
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

- **`modules/<nome>`**: o pacote `@meu-projeto/<nome>`, que o frontend e o backend podem importar.
- **`apps/backend/src/modules/<nome>`**: o módulo NestJS, com o endpoint `GET /<nome>`.

Módulos atuais:

| Módulo | Pacote | Endpoint |
|---|---|---|
| `auth` | `@meu-projeto/auth` | http://localhost:4000/auth |
| `reports` | `@meu-projeto/reports` | http://localhost:4000/reports |

Por enquanto, os dois só devolvem uma mensagem padrão: ainda não há login nem relatórios.

### Criar um módulo

1. Use a skill [`config-new-module`](../../repositorio-skills/skills/config-new-module/README.md) no Claude Code:

   ```
   cria o módulo billing com o namespace @meu-projeto
   ```

2. Acrescente o nome à lista `MODULES`, em `apps/frontend/src/app/page.tsx`, para ele aparecer na página inicial.
3. Acrescente uma linha à tabela acima.

### Alterar um módulo

Depois de alterar o código de um pacote em `modules/`, rode `npm run build` para os apps enxergarem a mudança. Para rodar os testes dele, use `npm test -w @meu-projeto/<nome>`.
