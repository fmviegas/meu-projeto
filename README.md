# meu-projeto

Este repositório tem um **projeto criado com as skills do Claude Code** [`config-project-fullstack`](../repositorio-skills/skills/config-project-fullstack/README.md) e [`config-new-module`](../repositorio-skills/skills/config-new-module/README.md). O pacote `packages/shared` dele serviu de modelo para a skill [`config-shared`](../repositorio-skills/skills/config-shared/README.md). As skills moram no repositório [`repositorio-skills`](../repositorio-skills/README.md), em `D:\Projetos\repositorio-skills`.

| Pasta | O que é |
|---|---|
| [`meu-projeto/`](meu-projeto/README.md) | O projeto: Next.js, NestJS e os módulos `auth` e `reports` |

## Rodar o projeto

Entre em `meu-projeto/` e siga o [README dele](meu-projeto/README.md#como-rodar). Os comandos `npm` não funcionam na raiz do repositório.

## Usar as skills

O Claude Code procura skills em `.claude/skills`, que não vai para o git. Depois de clonar, crie os links para o `repositorio-skills` no PowerShell, a partir da raiz deste repositório:

```powershell
New-Item -ItemType Directory -Force -Path .claude\skills
foreach ($skill in 'config-project-fullstack', 'config-new-module', 'config-shared', 'config-prisma', 'backend-prisma-tables', 'backend-prisma-repository') {
    New-Item -ItemType Junction -Path ".claude\skills\$skill" -Target "D:\Projetos\repositorio-skills\skills\$skill"
}
```

Depois, abra o Claude Code nesta pasta e peça em português:

```
cria um projeto fullstack chamado loja-online com namespace @loja
cria o módulo billing em loja-online com o namespace @loja
```
