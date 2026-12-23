# config-new-module

Skill que cria um **módulo de negócio** (ex.: `auth`, `billing`, `user-profile`) num monorepo criado com a [`config-project-fullstack`](../config-project-fullstack/README.md).

Cada módulo tem duas partes, e a skill cria as duas:

| Parte | Pasta | O que é |
|---|---|---|
| Pacote | `modules/<nome>` | O pacote `@namespace/<nome>`, com testes, que o frontend e o backend podem importar |
| Módulo do backend | `apps/backend/src/modules/<nome>` | O módulo NestJS, registrado no `AppModule`, com o endpoint `GET /<nome>` |

O trabalho é feito por dois scripts determinísticos, um para cada parte. No final, eles **verificam de verdade**: fazem o build, rodam os testes do pacote e chamam o endpoint.

> Este arquivo é a documentação para pessoas. As instruções para o agente (Claude) ficam no [`SKILL.md`](SKILL.md). Sempre que a skill mudar, atualize os dois.

---

## Pré-requisitos

- Um monorepo com `apps/frontend`, `apps/backend` e `workspaces` no `package.json` da raiz.
- As dependências instaladas (`npm install` na raiz).
- Internet, porque o script do pacote instala dependências.

As portas 3000 e 4000 **não** precisam estar livres: a verificação do endpoint usa outra porta.

---

## Como usar

### 1. Pedindo ao Claude (recomendado)

```
cria o módulo billing com o namespace @loja
```

Ou chame a skill pelo nome:

```
/config-new-module billing com namespace @loja
```

Informe sempre o **namespace**: a skill não o deduz e pergunta se faltar. Também dá para pedir só uma das partes:

```
cria só a parte do backend do módulo billing
```

Nesse caso, o namespace não é necessário.

### 2. Rodando os scripts direto no terminal

Na raiz do monorepo, um comando por vez, trocando `<pasta-da-skill>` pelo caminho desta pasta:

```bash
# 1. confere se a parte do backend pode ser criada (não cria nada)
node <pasta-da-skill>/scripts/new-nest-module.mjs --name billing --check
# 2. cria o pacote em modules/billing
node <pasta-da-skill>/scripts/new-module.mjs --name billing --namespace @loja
# 3. cria o módulo no backend
node <pasta-da-skill>/scripts/new-nest-module.mjs --name billing
```

### Opções

| Opção | `new-module.mjs` | `new-nest-module.mjs` | O que faz |
|---|---|---|---|
| `--name` | obrigatório | obrigatório | Nome do módulo, em minúsculas e com hífens (`user-profile`) |
| `--namespace` | obrigatório | não existe | Escopo npm. `loja` vira `@loja` |
| `--project` | opcional | opcional | Raiz do monorepo. O padrão é a pasta atual |
| `--check` | não existe | opcional | Só confere se dá para criar, sem criar nada |
| `--skip-verify` | opcional | opcional | Pula a verificação final. O módulo é criado, mas **não é testado** |

---

## O que é criado

```
modules/billing/                         pacote @loja/billing
├── package.json
├── tsconfig.json
├── jest.config.ts
└── src/
    ├── index.ts                         exporta MODULE_NAME e moduleInfo()
    └── index.test.ts                    testes do exemplo

apps/backend/src/modules/billing/
├── billing.module.ts                    BillingModule
└── billing.controller.ts                GET /billing
```

O endpoint responde:

```json
{ "message": "billing module is working" }
```

A parte do backend não tem testes nem service.

### Dependência do pacote shared

Se o projeto tiver o pacote de infraestrutura `packages/shared` (ex.: `@loja/shared`), o `package.json` do módulo novo já sai com ele em `dependencies`:

```json
"dependencies": {
  "@loja/shared": "*"
}
```

Assim, todo módulo de negócio depende do shared, e o turbo compila o shared antes do módulo. O nome do pacote vem do `name` em `packages/shared/package.json`. Sem `packages/shared`, o módulo fica igual ao template. A skill não cria o shared.

### Arquivos existentes que mudam

| Arquivo | Mudança |
|---|---|
| `package.json` (raiz) | `"modules/*"` em `workspaces` e `ts-node` em `devDependencies`, só no primeiro módulo |
| `turbo.json` | `dist/**` nas saídas do build, só no primeiro módulo |
| `apps/frontend/package.json` e `apps/backend/package.json` | O pacote do módulo como dependência |
| `package-lock.json` | Atualizado pelo `npm install` |
| `apps/backend/src/app.module.ts` | Registro do módulo NestJS |

---

## Depois de criado

- Importe o pacote no frontend ou no backend: `import { moduleInfo } from '@loja/billing'`.
- Depois de alterar o código em `modules/<nome>`, rode `npm run build` na raiz para os apps enxergarem a mudança.
- Rode os testes do pacote com `npm test -w @loja/billing`.
- Se o projeto tiver uma página de status ou uma lista de módulos no README, acrescente o módulo lá. A skill não faz isso.

---

## Quando algo dá errado

Os scripts param no primeiro erro, com `FAILED at step N: <motivo>`. Se o erro for na etapa 1, nada foi criado por aquele script.

| Mensagem | O que significa | O que fazer |
|---|---|---|
| `o namespace é obrigatório` | Faltou o `--namespace` | Informe o escopo, ex.: `--namespace @loja` |
| `nome de módulo inválido` | O nome tem maiúsculas, espaços ou `_` | Ex.: `billing` ou `user-profile` |
| `já existe. A skill nunca sobrescreve um módulo` | A pasta do módulo já existe | Use outro nome, ou crie só a parte que falta |
| `já existe em packages/shared` | O nome do módulo é o mesmo do pacote shared | Use outro nome |
| `app.module.ts já usa o nome ConfigModule` | O nome colide com outro módulo do backend, como `config` ou `app` | Use outro nome |
| `a rota /<nome> já é usada` | Já existe um controller com essa rota | Use outro nome |
| `Nest CLI (@nestjs/cli) não está instalado` | Faltam as dependências do projeto | Rode `npm install` na raiz |
| Erro depois da etapa 1 | A criação parou no meio, e os arquivos ficam no lugar para você investigar | Leia o motivo antes de desfazer. A skill nunca apaga nada |

---

## Mudar o que é gerado

| Para mudar | Edite |
|---|---|
| Os arquivos do pacote | `assets/` (tudo o que estiver ali é copiado para o módulo) |
| O controller e a mensagem padrão | `assets-nest/controller.ts` |

Nos modelos, `__NAMESPACE__`, `__MODULE_NAME__` e `__CLASS_NAME__` são trocados pelos valores do módulo. O `__CLASS_NAME__` só funciona no controller, e o `__NAMESPACE__`, só no pacote.

---

## Onde a skill fica

```
.agents/skills/config-new-module/        ← fonte (vai para o git)
├── README.md                            ← este arquivo
├── SKILL.md                             ← instruções para o Claude
├── assets/                              ← modelo do pacote
├── assets-nest/                         ← modelo do controller
└── scripts/
    ├── new-module.mjs                   ← cria o pacote
    └── new-nest-module.mjs              ← cria o módulo do backend

.claude/skills/config-new-module         ← link (junction) para a pasta acima
```

O link fica fora do git. Para recriá-lo depois de clonar, veja o [README do repositório](../../../README.md).

---

## Histórico de mudanças

| Data | Commit | Mudança |
|---|---|---|
| 2026-12-19 | `ee84a03` | Criação da skill: pacote em `modules/<nome>`, ligado ao frontend e ao backend, com build e testes. |
| 2026-12-20 | `945639d` | A skill também cria o módulo NestJS no backend, com `GET /<nome>`. |
| 2026-12-20 | `(este commit)` | Criação deste README. |
| 2026-12-23 | `(este commit)` | Se existir `packages/shared`, o módulo novo depende dele. |
