---
name: config-new-module
description: Cria um novo módulo de negócio (ex.: auth, billing, user-profile) em modules/<nome> de um monorepo Turborepo/npm com apps/frontend e apps/backend, de forma determinística a partir de templates (package.json com o namespace, tsconfig.json, jest.config.ts, src/index.ts, src/index.test.ts), liga o módulo como dependência "@<namespace>/<nome>": "*" no frontend e no backend, garante "modules/*" nos workspaces e ts-node na raiz, instala, faz o build e roda os testes do módulo. Use sempre que o usuário pedir para criar, adicionar, gerar ou "configurar" um módulo, pacote de domínio ou módulo de negócio no monorepo, mesmo que diga só "novo módulo auth com namespace @empresa". Exige namespace.
---

# config-new-module

Todo o trabalho é feito por um script determinístico, `scripts/new-module.mjs`. **Rode o script; não refaça os passos à mão nem invente outros.** Ele para no primeiro erro com uma mensagem clara, então dá para saber exatamente o que aconteceu.

## Antes de rodar

1. **Namespace é obrigatório.** Se o usuário não informou um namespace (ex.: `@meu-projeto`), **não execute a skill**: pergunte qual é. Não deduza o namespace do nome dos pacotes existentes. O usuário precisa dizer, porque ele vira o nome publicado do pacote (`@namespace/modulo`) e a chave de dependência no frontend e no backend. O script também se recusa a rodar sem `--namespace`.
2. **Nome do módulo** (ex.: `auth`), em kebab-case minúsculo. Se faltar, pergunte.
3. **Raiz do projeto:** a pasta que tem um `package.json` com `workspaces`, mais `apps/frontend` e `apps/backend`. Se a pasta atual não for a raiz, procure uma subpasta que seja (neste repositório costuma ser `meu-projeto/`) e passe `--project`. Se houver mais de uma candidata, pergunte qual.

## Como rodar

```bash
node <caminho-da-skill>/scripts/new-module.mjs --name <nome-do-modulo> --namespace @escopo [--project <raiz-do-monorepo>]
```

| Opção | Padrão | Significado |
|---|---|---|
| `--name` | obrigatório | Nome da pasta `modules/<nome>` e do pacote. Kebab-case minúsculo. |
| `--namespace` | obrigatório | Escopo npm. `empresa` é aceito e vira `@empresa`. |
| `--project` | pasta atual | Raiz do monorepo. |
| `--skip-verify` | desligado | Pula o build e os testes. Use só se o usuário pedir. |

A instalação e o build (inclusive o `next build` do frontend) levam alguns minutos: use um timeout de uns 10 minutos.

## O que o script faz (em ordem)

1. **Pré-verificação:** namespace e nome presentes e válidos; raiz com `package.json`, `apps/frontend` e `apps/backend`; `modules/<nome>` **não** existe (ele nunca sobrescreve).
2. Cria `modules/` se não existir e `modules/<nome>/`.
3. Copia os templates de `assets/` trocando `__NAMESPACE__` e `__MODULE_NAME__`:
   - `package.json`: nome `@namespace/nome`, `main`/`types` em `dist/`, scripts `build`, `check-types`, `test`.
   - `tsconfig.json`: CommonJS, `src/` → `dist/` com `.d.ts`; os `*.test.ts` ficam fora do build.
   - `jest.config.ts`: preset `ts-jest`, ambiente node. É por ser `.ts` que o Jest precisa do `ts-node`.
   - `src/index.ts` e `src/index.test.ts`: uma exportação de exemplo e o teste dela.
4. No `package.json` da raiz: insere `"modules/*"` em `workspaces` (em ordem alfabética, entre `apps/*` e `packages/*`) e `"ts-node": "^10.9.2"` em `devDependencies`. Se o ts-node já estiver lá, mantém a versão existente.
5. Adiciona `"@namespace/nome": "*"` em `dependencies` de `apps/frontend` e `apps/backend`, em ordem alfabética.
6. Acrescenta `dist/**` às `outputs` da tarefa `build` no `turbo.json`. Sem isso, quando o cache do turbo acerta, ele não restaura o `dist/` do módulo e quem importa o módulo quebra.
7. `npm install` na raiz, o que linka o módulo como workspace.
8. Confere se cada arquivo gerado é idêntico ao template e se `node_modules/@namespace/nome` existe.
9. `npm run build` na raiz (turbo; `^build` compila o módulo antes dos apps), confere `dist/index.js` e roda `npm test -w @namespace/nome`.

Código de saída `0` e a linha final `SUCCESS:` significam que o módulo foi criado, compilado e testado.

## Depois de rodar

- **Sucesso:** diga onde o módulo ficou, o nome do pacote e como importá-lo (`import { moduleInfo } from '@namespace/nome'`) no frontend ou no backend. Diga também quais arquivos da raiz mudaram (`package.json`, `turbo.json` e os dois `package.json` dos apps).
- **Falha na etapa 1:** nada foi criado. Repasse o motivo e corrija a entrada com o usuário. Se o módulo já existir, é trabalho do usuário: **nunca ofereça apagar.**
- **Falha numa etapa posterior:** a última linha diz `FAILED at step N/9: <motivo>`. Repasse essa linha e não termine os passos à mão. A pasta do módulo e as edições nos `package.json` ficam no lugar para inspeção. Pergunte antes de desfazê-las (`git checkout` dos JSON e remoção só de `modules/<nome>`, que este run criou).

## Mudar os templates

Os arquivos do módulo vêm literalmente de `assets/`. Para mudar o que todo módulo novo recebe, edite esses arquivos. Os únicos placeholders são `__NAMESPACE__` (ex.: `@meu-projeto`) e `__MODULE_NAME__` (ex.: `auth`). Todo arquivo dentro de `assets/` é copiado, então um arquivo novo ali passa a ser criado também.
