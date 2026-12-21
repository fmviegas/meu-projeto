---
name: config-project-fullstack
description: Scaffold a new fullstack monorepo from absolute zero, deterministically - Turborepo (npm) with a Next.js frontend on port 3000 and a NestJS backend on port 4000 (with @nestjs/config, CORS and PORT read from .env), plus .env/.env.example files, an optional rename of every package to an npm scope/namespace (e.g. @acme), and a check that both apps really run. Use this whenever the user asks to create, set up, bootstrap, scaffold or "configurar" a new project/monorepo with Next + Nest, a turbo frontend/backend, or a "projeto fullstack", even if they only give a project name or a namespace like @empresa.
---

# config-project-fullstack

All the work is done by one deterministic script, `scripts/setup-project.mjs`. **Run the script. Do not repeat its steps by hand or improvise other ones.** It fails fast with a clear message if anything goes wrong, so you can tell exactly what happened.

## How to run

Run it from the folder where the new project should be created. That folder is the parent: the project goes in `<parent>/<name>`.

```bash
node .agents/skills/config-project-fullstack/scripts/setup-project.mjs --name <project-name> [--namespace @scope]
```

| Option | Default | Meaning |
|---|---|---|
| `--name` | `meu-projeto` | Folder name / root package name. Lowercase npm-valid name. |
| `--namespace` | none | npm scope applied to **every** workspace package at the end (`@acme` -> `@acme/frontend`, `@acme/backend`, `@acme/ui`, `@acme/eslint-config`, `@acme/typescript-config`). `acme` is accepted and normalised to `@acme`. |
| `--dir` | current directory | Parent folder in which `<name>/` is created. |
| `--skip-verify` | off | Skip all of step 13 (lint, type check, tests, the `.env` check and starting both servers). Use it only if the user asks for it. |

Get the project name and the namespace from the user's request. If no namespace is given, don't pass one; the template's names stay as they are (`frontend`, `backend`, `@repo/*`).

If no name is given, use the default (`meu-projeto`), but first check whether `<parent>/meu-projeto` already exists. It usually does, because it is the user's working project. In that case, ask the user for a name instead of running the script.

Before running, also check that ports 3000 and 4000 are free. They are often busy because the user's existing project is running `npm run dev`. If they are, tell the user and ask whether to stop that process or to run with `--skip-verify`. Never kill a process the user started without asking.

A full run takes several minutes (network installs plus a Next.js first compile), so give it a generous timeout of about 15 minutes, or run it in the background.

## What the script does (in order)

1. **Preflight:** Node >= 20, npm present, target folder does **not** exist (it never overwrites), and ports 3000/4000 free (unless `--skip-verify`).
2. `npx create-turbo@latest <name> -m npm`
3. Deletes everything in `apps/` (with a guard that refuses to delete anything outside `apps/`).
4. `npx create-next-app@latest frontend --yes --src-dir --use-npm` (in `apps/`)
5. `npm i -g @nestjs/cli`
6. `nest new backend -g -p npm` (in `apps/`)
7. `npm install @nestjs/config` (in `apps/backend`)
8. Writes `apps/backend/src/app.module.ts` (`ConfigModule.forRoot({ isGlobal: true })`) and `src/main.ts` (`enableCors()`, `process.env.PORT ?? 4000`), and adds `"dev": "nest start --watch"`. If the generated Nest project is ESM (`"type": "module"`, which is what Nest CLI 12+ produces), relative imports get a `.js` suffix (`'./app.module.js'`). Without that suffix `nest build` fails with `TS2307: Cannot find module './app.controller'`. `main.ts` ends with `void bootstrap();` rather than `bootstrap();`, because Nest 12's oxlint rejects an unhandled promise (`no-floating-promises`).
9. Creates `apps/frontend/.env.example` (`NEXT_PUBLIC_API_URL=http://localhost:4000`) and `apps/backend/.env.example` (`PORT=4000`), and copies each to `.env`. It replaces the root `README.md`, which `create-turbo` writes about the template apps deleted in step 3, with `assets/README.md` (in Portuguese; `__PROJECT_NAME__` becomes the project name and `__NAMESPACE__` becomes the namespace, or `@repo` if none was given). It also fixes two `.gitignore` gaps in the generated code: it adds `!.env.example` to `apps/frontend/.gitignore`, because create-next-app's `.env*` rule would hide the example file, and it adds `*.tsbuildinfo` to the root `.gitignore`, because `nest new -g` creates no `.gitignore` and the backend build leaves that artifact behind.
10. Removes the nested lockfiles left behind by the generators and runs `npm install` at the root, so the npm workspaces share one lockfile. Before that install, it sets the root `typescript` devDependency to the frontend's version. create-turbo pins TypeScript 7 at the root, while create-next-app uses TypeScript 5. npm hoists `ts-api-utils` (used by the frontend's typescript-eslint) to the root, where it loads TS 7 and crashes `eslint` with `Cannot read properties of undefined (reading 'Intrinsic')`. Adding `ts-api-utils` to the frontend does **not** fix this, because npm dedupes it back to the root. `packages/ui` (TS 7) and the backend (TS 6) keep their own versions.
11. **If you passed `--namespace`:** renames every workspace package and updates every reference to it (dependency keys, imports, `tsconfig` `extends`, ESLint configs, READMEs). It then reinstalls and fails if any old name is still referenced. This runs after all the generators, so it can't interfere with them.
12. Checks that every written file matches exactly. If the project is inside a git repository, it also asks git (`git check-ignore`) to confirm that `.env` files are ignored, `.env.example` files are tracked and `*.tsbuildinfo` is ignored.
13. **Runtime check:** runs `npm run lint` and `npm run check-types` (turbo, every workspace) and the backend's `npm test` and `npm run test:e2e`. Then it builds the backend and proves that `ConfigService.get('PORT') === '4000'` with no `PORT` in the environment, which means the value really came from `.env`. Then it starts `npm run dev` (turbo), waits for HTTP 200 on `:3000` and `:4000`, checks the CORS header, and stops the servers.

Exit code `0` and a final `SUCCESS:` line mean the project is created **and** verified.

## After it runs

- **Success:** tell the user where the project is, which package names it ended up with, and that `npm run dev` in the project root starts both apps (frontend http://localhost:3000, backend http://localhost:4000).
- **Failure at step 1 (preflight):** nothing was created. Report the reason: the folder already exists, a port is busy, or a name or namespace is invalid. Fix the input with the user, for example with another `--name`, then run the script again. If the target folder already exists, it is an existing project. **Never offer to delete it.**
- **Failure at a later step:** the last line reads `FAILED at step N/13: <reason>`. Report that line. Don't try to finish the remaining steps by hand: the half-created folder is left in place for inspection, and a re-run refuses to overwrite it. Ask the user before deleting that half-created folder (only the one this run created), then run the script again.
- **If you used `--skip-verify`:** say so, and say that lint, tests and the server check were not run.

## Maintaining this skill

`README.md` in this folder is the human-facing guide, written in Portuguese. Whenever you change `SKILL.md`, `scripts/setup-project.mjs` or `assets/README.md`, update `README.md` in the same commit. That covers the options, the steps table, the error table, the "Ajustes" table, and a new row in "Histórico de mudanças" with the date and commit hash.

## Notes

- The generators run with `@latest`, so each new project gets the current Next/Nest/Turbo versions. The *process* is deterministic, but the versions are not frozen.
- Every child process runs **without** an inherited `PORT` variable. `next dev` honours `PORT`, so a shell that exports `PORT=4000` would otherwise start the frontend on the backend's port.
- `npm i -g @nestjs/cli` changes the user's global npm packages, exactly as in the original manual steps.
