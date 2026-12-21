#!/usr/bin/env node
// Cria um módulo NestJS em <projeto>/apps/backend/src/modules/<nome> com o Nest CLI (nest generate),
// registra no AppModule e cria um controller com GET /<nome>. Não gera testes.
// Uso: node new-nest-module.mjs --name <nome-do-modulo> [--project <raiz>] [--check] [--skip-verify]

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOTAL = 5;
const TEMPLATE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets-nest', 'controller.ts');
const NAME_RE = /^[a-z][a-z0-9]*(-[a-z][a-z0-9]*)*$/;
const START_TIMEOUT_MS = 45_000;

let current = 0;
let server;
function step(title) {
  current += 1;
  console.log(`\n[${current}/${TOTAL}] ${title}`);
}
function fail(reason) {
  server?.kill();
  console.error(`\nFAILED at step ${current}/${TOTAL}: ${reason}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { check: false, skipVerify: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const value = () => {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) fail(`a opção ${a} precisa de um valor`);
      i += 1;
      return v;
    };
    if (a === '--name') args.name = value();
    else if (a === '--project') args.project = value();
    else if (a === '--check') args.check = true;
    else if (a === '--skip-verify') args.skipVerify = true;
    else fail(`opção desconhecida: ${a}`);
  }
  return args;
}

function listTs(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return listTs(full);
    return e.name.endsWith('.ts') ? [full] : [];
  });
}

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

// ---------------------------------------------------------------------------
const args = parseArgs(process.argv.slice(2));

step('Pré-verificação');
if (!args.name) fail('o nome do módulo é obrigatório (ex.: --name auth). Nada foi criado.');
const name = args.name;
if (!NAME_RE.test(name)) fail(`nome de módulo inválido: "${name}" (use kebab-case minúsculo, ex.: auth ou user-profile)`);
const className = name.split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join('');

const root = path.resolve(args.project ?? process.cwd());
const backend = path.join(root, 'apps', 'backend');
const src = path.join(backend, 'src');
const appModule = path.join(src, 'app.module.ts');
for (const f of [path.join(root, 'package.json'), path.join(backend, 'package.json'), appModule]) {
  if (!fs.existsSync(f)) fail(`não encontrei ${f}. --project precisa apontar para a raiz do monorepo.`);
}
const moduleDir = path.join(src, 'modules', name);
const relDir = `apps/backend/src/modules/${name}`;
if (fs.existsSync(moduleDir)) fail(`${moduleDir} já existe. A skill nunca sobrescreve um módulo.`);
// Ex.: "config" geraria um segundo ConfigModule no AppModule; "app", um segundo AppModule.
if (new RegExp(`\\b${className}Module\\b`).test(fs.readFileSync(appModule, 'utf8'))) {
  fail(`app.module.ts já usa o nome ${className}Module. Escolha outro nome para o módulo.`);
}
const routeRe = new RegExp(`@Controller\\(\\s*['"\`]/?${name}/?['"\`]`);
const clash = listTs(src).find((f) => routeRe.test(fs.readFileSync(f, 'utf8')));
if (clash) fail(`a rota /${name} já é usada por ${clash}`);
const cliDir = [backend, root]
  .map((d) => path.join(d, 'node_modules', '@nestjs', 'cli'))
  .find((d) => fs.existsSync(path.join(d, 'package.json')));
if (!cliDir) fail(`Nest CLI (@nestjs/cli) não está instalado. Rode "npm install" em ${root}.`);
const { bin } = JSON.parse(fs.readFileSync(path.join(cliDir, 'package.json'), 'utf8'));
const nestBin = path.join(cliDir, typeof bin === 'string' ? bin : bin.nest);
console.log(`projeto: ${root}\nmódulo:  ${className}Module -> ${relDir}`);
if (args.check) {
  console.log('\nCHECK OK: nada foi criado (--check)');
  process.exit(0);
}

step('Gerar o módulo e o controller com o Nest CLI (registra no AppModule)');
for (const g of [['module', `modules/${name}`], ['controller', `modules/${name}`, '--no-spec']]) {
  console.log(`$ nest generate ${g.join(' ')}   (em ${backend})`);
  const r = spawnSync(process.execPath, [nestBin, 'generate', ...g], { cwd: backend, stdio: 'inherit' });
  if (r.error) fail(`não foi possível executar o Nest CLI: ${r.error.message}`);
  if (r.status !== 0) fail(`"nest generate ${g.join(' ')}" terminou com código ${r.status}`);
}

step(`Escrever o controller padrão (GET /${name})`);
const controllerFile = path.join(moduleDir, `${name}.controller.ts`);
const moduleFile = path.join(moduleDir, `${name}.module.ts`);
for (const f of [controllerFile, moduleFile]) if (!fs.existsSync(f)) fail(`o Nest CLI não gerou ${f}`);
fs.writeFileSync(
  controllerFile,
  fs.readFileSync(TEMPLATE, 'utf8').replaceAll('__MODULE_NAME__', name).replaceAll('__CLASS_NAME__', className),
);
console.log(`  ~ ${relDir}/${name}.controller.ts`);

step('Conferir o registro do controller e do módulo');
// Precisa aparecer pelo menos duas vezes: no import e no decorator.
const uses = (file, id) => (fs.readFileSync(file, 'utf8').match(new RegExp(`\\b${id}\\b`, 'g')) ?? []).length >= 2;
if (!uses(moduleFile, `${className}Controller`)) fail(`${className}Controller não foi registrado em ${moduleFile}`);
if (!uses(appModule, `${className}Module`)) fail(`${className}Module não foi registrado em ${appModule}`);
console.log(`  ${className}Controller -> ${className}Module -> AppModule ok`);

step('Build do backend e chamada real ao endpoint');
if (args.skipVerify) {
  console.log('  PULADO (--skip-verify): build e endpoint não foram verificados');
} else {
  // Via turbo, para compilar antes os módulos de modules/* de que o backend depende.
  const build = 'npx turbo run build --filter=./apps/backend';
  console.log(`$ ${build}   (em ${root})`);
  const r = spawnSync(build, { cwd: root, stdio: 'inherit', shell: true });
  if (r.status !== 0) fail(`o build do backend terminou com código ${r.status}`);

  // Porta livre: não conflita com um backend que já esteja rodando na 4000.
  const port = await freePort();
  let log = '';
  let exited = false;
  server = spawn(process.execPath, ['dist/main.js'], {
    cwd: backend,
    env: { ...process.env, PORT: String(port), NO_COLOR: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (const s of [server.stdout, server.stderr]) s.on('data', (d) => (log += d));
  server.on('error', (e) => { log += e.message; exited = true; });
  server.on('exit', () => (exited = true));

  let res;
  let url;
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (!res) {
    if (exited) fail(`o backend encerrou ao iniciar:\n${log}`);
    if (Date.now() > deadline) fail(`o backend não respondeu em ${START_TIMEOUT_MS / 1000}s:\n${log}`);
    // O log do Nest traz a rota final, já com um eventual prefixo global (ex.: /api/auth).
    const route = log.match(new RegExp(`Mapped \\{(/(?:[^,}]*/)?${name}), GET\\}`))?.[1] ?? `/${name}`;
    url = `http://localhost:${port}${route}`;
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    } catch {
      await new Promise((ok) => setTimeout(ok, 250));
    }
  }
  const body = await res.text();
  if (res.status === 401 || res.status === 403) {
    console.log(`  AVISO: GET ${url} -> ${res.status}. A rota responde atrás de um guard global; a mensagem não foi conferida.`);
  } else {
    if (res.status !== 200 || !body.includes(`${name} module is working`)) fail(`GET ${url} -> ${res.status} ${body}`);
    console.log(`  GET ${url} -> 200 ${body}`);
  }
  server.kill();
}

console.log(
  `\nSUCCESS: ${className}Module criado em ${relDir} e registrado no AppModule` +
    (args.skipVerify ? ' (sem verificação: --skip-verify)' : ', build e endpoint ok'),
);
