# meu-projeto

Monorepo fullstack com **Next.js** no frontend e **NestJS** no backend, organizado com Turborepo e npm workspaces.

## Como rodar

Você precisa do Node.js, do npm e do Docker, que roda o banco. As versões exigidas estão em `engines` e `devEngines`, no `package.json`.

Na primeira vez, instale as dependências e crie os arquivos `.env`, que não vão para o git:

```bash
npm install
cp apps/frontend/.env.example apps/frontend/.env
cp apps/backend/.env.example apps/backend/.env
```

Com o Docker aberto, ligue o banco e crie as tabelas:

```bash
npm run db:start -w apps/backend
npm run db:migrate -w apps/backend
```

Depois, sempre a partir desta pasta:

```bash
npm run dev
```

O comando sobe os dois apps juntos. O backend só sobe com o banco ligado (`db:start`). Para parar, use `Ctrl+C`.

| App | Endereço |
|---|---|
| Frontend: status dos módulos | http://localhost:3000 |
| Frontend: criar conta, entrar e minha conta | http://localhost:3000/cadastro, `/login` e `/conta` |
| Backend | http://localhost:4000 |

## Estrutura

```
apps/
├── frontend/            Next.js (App Router, TypeScript, Tailwind)
└── backend/             NestJS (configuração pelo .env, CORS só para o frontend, Prisma e Postgres)
modules/                 módulos de negócio, um pacote por pasta
packages/
├── shared/              entidade base, erros, repositórios e validação
├── ui/                  componentes React compartilhados
├── eslint-config/       configuração de ESLint compartilhada
└── typescript-config/   tsconfig compartilhado
```

## Variáveis de ambiente

| Arquivo | Variável | Para que serve |
|---|---|---|
| `apps/frontend/.env` | `NEXT_PUBLIC_API_URL` | Endereço do backend. Fica visível no navegador: não guarde segredos aqui. |
| `apps/backend/.env` | `PORT` | Porta do backend. |
| `apps/backend/.env` | `CORS_ORIGINS` | Origens que podem chamar a API pelo navegador, inclusive com o cookie do login, separadas por vírgula. Sem ela, só `http://localhost:3000`. Em produção, informe o endereço do frontend. |
| `apps/backend/.env` | `DATABASE_URL` | Conexão com o Postgres. A do `.env.example` é a do banco de desenvolvimento, no Docker. |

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
| `npm test` | Testes unitários de todos os pacotes |
| `npm run test:e2e` | Testes de ponta a ponta do backend |
| `npm test -w apps/backend` | Testes unitários só do backend (ou `apps/frontend`) |

Os do banco são do backend, então levam `-w apps/backend` no fim:

| Comando | O que faz |
|---|---|
| `npm run db:start` / `npm run db:stop` | Liga e desliga o banco. Desligar não apaga os dados |
| `npm run db:plan -w apps/backend -- --name <nome>` | Cria uma migração a partir de `apps/backend/src/prisma/*.prisma` |
| `npm run db:migrate` | Aplica as migrações pendentes |
| `npm run db:studio` | Abre o navegador de dados |
| `npm run test:db` | Testes que usam o banco, num banco separado (`meu_projeto_test`) |

O GitHub Actions roda build, lint, tipos e testes, inclusive os do banco, a cada push na `master` e em cada pull request (`.github/workflows/ci.yml`, na raiz do repositório).

## Módulos

Cada módulo de negócio tem duas partes:

- **`modules/<nome>`**: o pacote `@meu-projeto/<nome>`, que o frontend e o backend podem importar.
- **`apps/backend/src/modules/<nome>`**: o módulo NestJS, com o endpoint `GET /<nome>`.

Módulos atuais:

| Módulo | Pacote | Endpoint |
|---|---|---|
| `auth` | `@meu-projeto/auth` | http://localhost:4000/auth |
| `reports` | `@meu-projeto/reports` | http://localhost:4000/reports |

O `auth` já cadastra usuários, em `POST /auth/register`: valida os dados, guarda só o hash da senha (scrypt) e recusa e-mail repetido. Respostas: 201, 409 (e-mail em uso), 422 (dados inválidos) e 429 (mais de 10 tentativas por minuto, por IP).

O login usa sessões guardadas no banco e um cookie que o JavaScript da página não lê:

| Rota | O que faz | Respostas |
|---|---|---|
| `POST /auth/login` | Confere e-mail e senha e cria o cookie | 200, 401 (e-mail ou senha errados, sem dizer qual), 422 e 429 |
| `POST /auth/logout` | Encerra a sessão e apaga o cookie | 204 |
| `GET /auth/me` | Devolve id, nome e e-mail de quem entrou | 200 e 401 |

- A sessão termina após 1 dia sem uso, ou 7 dias depois do login.
- O login aceita 5 tentativas a cada 15 minutos por e-mail e IP, e 30 por IP, contando as que deram certo.
- No frontend, as chamadas ficam em `apps/frontend/src/lib/auth-api.ts`, com `credentials: "include"`: sem isso, o navegador não envia nem guarda o cookie.
- Quem valida é a API. As telas só trocam os códigos de erro por textos, em `apps/frontend/src/lib/form-errors.ts`: ao criar uma regra nova no cadastro, acrescente o texto dela ali.
- Ao entrar e ao sair, a página é recarregada de propósito: o Next guarda na memória as páginas visitadas, com o que foi digitado.
- Em produção, o site e a API precisam de HTTPS e do mesmo domínio (ex.: `app.exemplo.com` e `api.exemplo.com`), `CORS_ORIGINS` com o endereço do site e `NODE_ENV=production`. Atrás de um proxy, configure o `trust proxy` do Express, senão todos parecem ter o mesmo IP.

Para testar à mão, use o [`auth.integration.http`](apps/backend/src/modules/auth/auth.integration.http) com a extensão REST Client do VS Code.

**Toda rota do backend exige login**, a não ser que tenha `@Public()`, do `@nestjs/authentication`. Para saber quem entrou, use `@CurrentUser() user: LoggedUser`.

O `reports` só devolve uma mensagem padrão.

### Criar um módulo

1. Use a skill [`config-new-module`](../../repositorio-skills/skills/config-new-module/README.md) no Claude Code:

   ```
   cria o módulo billing com o namespace @meu-projeto
   ```

2. Acrescente o nome à lista `MODULES`, em `apps/frontend/src/app/page.tsx`, para ele aparecer na página inicial.
3. Acrescente uma linha à tabela acima.
4. O `GET /<nome>` do módulo novo sai com `@Public()`, para a página inicial conseguir consultá-lo. As outras rotas que você criar nele exigem login.

### Alterar um módulo

Depois de alterar o código de um pacote em `modules/`, rode `npm run build` para os apps enxergarem a mudança. Para rodar os testes dele, use `npm test -w @meu-projeto/<nome>`.
