---
name: config-new-module
description: Cria um novo módulo de negócio (ex.: auth, billing, user-profile) em modules/<nome> de um monorepo Turborepo/npm com apps/frontend e apps/backend, de forma determinística a partir de templates (package.json com o namespace, tsconfig.json, jest.config.ts, src/index.ts, src/index.test.ts), liga o módulo como dependência "@<namespace>/<nome>": "*" no frontend e no backend, garante "modules/*" nos workspaces e ts-node na raiz, instala, faz o build e roda os testes do módulo. Também cria o módulo NestJS correspondente em apps/backend/src/modules/<nome> com o Nest CLI, registrado no AppModule e com um controller GET /<nome> que retorna uma mensagem padrão. Use sempre que o usuário pedir para criar, adicionar, gerar ou "configurar" um módulo, pacote de domínio ou módulo de negócio no monorepo, mesmo que diga só "novo módulo auth com namespace @empresa", ou um módulo, controller ou endpoint padrão no backend Nest. Exige namespace (menos quando for só o módulo do backend).
---

# config-new-module

Todo o trabalho é feito por dois scripts determinísticos e independentes. **Rode os scripts; não refaça os passos à mão nem invente outros.** Cada um para no primeiro erro com uma mensagem clara, então dá para saber exatamente o que aconteceu.

| Script | O que cria |
|---|---|
| `scripts/new-module.mjs` | O módulo de negócio em `modules/<nome>` (pacote `@namespace/nome`). |
| `scripts/new-nest-module.mjs` | O módulo NestJS em `apps/backend/src/modules/<nome>`, com `GET /<nome>`. |

**Qual rodar:**

- **Módulo novo (padrão):** os dois, na ordem da seção "Como rodar".
- **Só o módulo do backend**, ou o módulo já existe em `modules/<nome>` e falta o do backend: só o `new-nest-module.mjs`. Ele não usa namespace, então não pergunte.
- **Só o pacote em `modules/`**, se o usuário disser que não quer o módulo no backend: só o `new-module.mjs`.

As seções abaixo descrevem o `new-module.mjs`, a não ser quando dizem o contrário. O outro está em "Módulo NestJS no backend".

## Antes de rodar

1. **Namespace é obrigatório.** Se o usuário não informou um namespace (ex.: `@meu-projeto`), **não execute a skill**: pergunte qual é. Não deduza o namespace do nome dos pacotes existentes. O usuário precisa dizer, porque ele vira o nome publicado do pacote (`@namespace/modulo`) e a chave de dependência no frontend e no backend. O script também se recusa a rodar sem `--namespace`.
2. **Nome do módulo** (ex.: `auth`), em kebab-case minúsculo. Se faltar, pergunte.
3. **Raiz do projeto:** a pasta que tem um `package.json` com `workspaces`, mais `apps/frontend` e `apps/backend`. Se a pasta atual não for a raiz, procure uma subpasta que seja (neste repositório costuma ser `meu-projeto/`) e passe `--project`. Se houver mais de uma candidata, pergunte qual.

## Como rodar

Rode um comando por vez e só siga para o próximo se o anterior terminar com código `0`:

```bash
# 1. Confere se o módulo do backend pode ser criado (não cria nada)
node <caminho-da-skill>/scripts/new-nest-module.mjs --name <nome-do-modulo> [--project <raiz-do-monorepo>] --check
# 2. Módulo de negócio em modules/<nome>
node <caminho-da-skill>/scripts/new-module.mjs --name <nome-do-modulo> --namespace @escopo [--project <raiz-do-monorepo>]
# 3. Módulo NestJS em apps/backend/src/modules/<nome>
node <caminho-da-skill>/scripts/new-nest-module.mjs --name <nome-do-modulo> [--project <raiz-do-monorepo>]
```

O passo 1 evita ficar com o trabalho pela metade: um nome como `config` serve em `modules/`, mas colide com o `ConfigModule` no backend. Se ele falhar só porque falta `npm install`, rode o `npm install` na raiz e repita.

Opções do `new-module.mjs`:

| Opção | Padrão | Significado |
|---|---|---|
| `--name` | obrigatório | Nome da pasta `modules/<nome>` e do pacote. Kebab-case minúsculo. |
| `--namespace` | obrigatório | Escopo npm. `empresa` é aceito e vira `@empresa`. |
| `--project` | pasta atual | Raiz do monorepo. |
| `--skip-verify` | desligado | Pula o build e os testes. Use só se o usuário pedir. |

A instalação e o build (inclusive o `next build` do frontend) levam alguns minutos: use um timeout de uns 10 minutos.

## O que o script faz (em ordem)

1. **Pré-verificação:** namespace e nome presentes e válidos; raiz com `package.json`, `apps/frontend` e `apps/backend`; `modules/<nome>` **não** existe (ele nunca sobrescreve). Detecta o pacote de infraestrutura `packages/shared` (lê o `name` do `package.json` dele) e recusa um módulo com esse mesmo nome de pacote.
2. Cria `modules/` se não existir e `modules/<nome>/`.
3. Copia os templates de `assets/` trocando `__NAMESPACE__` e `__MODULE_NAME__`:
   - `package.json`: nome `@namespace/nome`, `main`/`types` em `dist/`, scripts `build`, `check-types`, `test`. Se `packages/shared` existir, ganha também `"<nome do shared>": "*"` em `dependencies`: todo módulo de negócio depende do shared. Sem `packages/shared`, fica igual ao template.
   - `tsconfig.json`: CommonJS, `src/` → `dist/` com `.d.ts`; os `*.test.ts` ficam fora do build.
   - `jest.config.ts`: preset `ts-jest`, ambiente node. É por ser `.ts` que o Jest precisa do `ts-node`.
   - `src/index.ts` e `src/index.test.ts`: uma exportação de exemplo e o teste dela.
4. No `package.json` da raiz: insere `"modules/*"` em `workspaces` (em ordem alfabética, entre `apps/*` e `packages/*`) e `"ts-node": "^10.9.2"` em `devDependencies`. Se o ts-node já estiver lá, mantém a versão existente.
5. Adiciona `"@namespace/nome": "*"` em `dependencies` de `apps/frontend` e `apps/backend`, em ordem alfabética.
6. Acrescenta `dist/**` às `outputs` da tarefa `build` no `turbo.json`. Sem isso, quando o cache do turbo acerta, ele não restaura o `dist/` do módulo e quem importa o módulo quebra.
7. `npm install` na raiz, o que linka o módulo como workspace.
8. Confere se cada arquivo gerado é idêntico ao template (com a dependência do shared, se houver) e se `node_modules/@namespace/nome` existe.
9. `npm run build` na raiz (turbo; `^build` compila o módulo antes dos apps), confere `dist/index.js` e roda `npm test -w @namespace/nome`.

Código de saída `0` e a linha final `SUCCESS:` significam que o módulo foi criado, compilado e testado.

## Módulo NestJS no backend (`new-nest-module.mjs`)

Opções: `--name` (obrigatório), `--project`, `--check` (só a pré-verificação) e `--skip-verify` (pula o build e a chamada ao endpoint; só se o usuário pedir).

1. **Pré-verificação:** nome válido; `apps/backend/src/app.module.ts` existe; Nest CLI instalado; a pasta do módulo, o nome da classe no `app.module.ts` e a rota `/<nome>` ainda não estão em uso.
2. Roda `nest generate module modules/<nome>` e `nest generate controller modules/<nome> --no-spec`. É o próprio Nest CLI que registra o controller no módulo e o módulo no `AppModule`.
3. Troca o controller vazio gerado pelo template `assets-nest/controller.ts`: `GET /<nome>` retorna `{ "message": "<nome> module is working" }`.
4. Confere os dois registros.
5. Compila o backend, sobe numa porta livre (não mexe em um backend que já esteja na 4000), chama o endpoint e encerra.

Não cria testes nem service: só o módulo e o controller.

## Depois de rodar

- **Sucesso:** diga onde o módulo ficou, o nome do pacote, se ele passou a depender do shared (a linha `shared:` da pré-verificação diz isso) e como importá-lo (`import { moduleInfo } from '@namespace/nome'`) no frontend ou no backend. Diga também quais arquivos da raiz mudaram (`package.json`, `turbo.json` e os dois `package.json` dos apps). Se criou o módulo do backend, diga também a pasta, o endpoint `GET /<nome>` e que o `apps/backend/src/app.module.ts` mudou.
- **Falha na etapa 1:** nada foi criado. Repasse o motivo e corrija a entrada com o usuário. Se o módulo já existir, é trabalho do usuário: **nunca ofereça apagar.**
- **Falha numa etapa posterior:** a última linha diz `FAILED at step N/9: <motivo>` (`N/5` no `new-nest-module.mjs`). Repasse essa linha e não termine os passos à mão. A pasta do módulo e as edições nos `package.json` ficam no lugar para inspeção. Pergunte antes de desfazê-las (`git checkout` dos JSON e remoção só de `modules/<nome>`, que este run criou). No backend, o que desfazer é `apps/backend/src/modules/<nome>` e a edição no `app.module.ts`.

## Mudar os templates

Os arquivos do módulo vêm literalmente de `assets/`. Para mudar o que todo módulo novo recebe, edite esses arquivos. Os únicos placeholders são `__NAMESPACE__` (ex.: `@meu-projeto`) e `__MODULE_NAME__` (ex.: `auth`). Todo arquivo dentro de `assets/` é copiado, então um arquivo novo ali passa a ser criado também.

O controller do backend vem de `assets-nest/controller.ts`, com os placeholders `__MODULE_NAME__` e `__CLASS_NAME__` (ex.: `UserProfile`). Ele fica fora de `assets/` de propósito, porque tudo ali é copiado para `modules/<nome>`.
