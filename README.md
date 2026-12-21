# meu-projeto

Este repositório tem duas coisas: **skills do Claude Code** que criam projetos fullstack com Next.js e NestJS, e um **projeto criado com elas**.

| Pasta | O que é |
|---|---|
| [`meu-projeto/`](meu-projeto/README.md) | O projeto: Next.js, NestJS e os módulos `auth` e `reports` |
| [`.agents/skills/config-project-fullstack/`](.agents/skills/config-project-fullstack/README.md) | Skill que cria um projeto do zero |
| [`.agents/skills/config-new-module/`](.agents/skills/config-new-module/README.md) | Skill que cria um módulo num projeto existente |

## Rodar o projeto

Entre em `meu-projeto/` e siga o [README dele](meu-projeto/README.md#como-rodar). Os comandos `npm` não funcionam na raiz do repositório.

## Usar as skills

O Claude Code procura skills em `.claude/skills`, que não vai para o git. Depois de clonar, crie os links no PowerShell, a partir da raiz do repositório:

```powershell
New-Item -ItemType Directory -Force -Path .claude\skills
foreach ($skill in 'config-project-fullstack', 'config-new-module') {
    New-Item -ItemType Junction -Path ".claude\skills\$skill" -Target "$PWD\.agents\skills\$skill"
}
```

Depois, abra o Claude Code nesta pasta e peça em português:

```
cria um projeto fullstack chamado loja-online com namespace @loja
cria o módulo billing em loja-online com o namespace @loja
```
