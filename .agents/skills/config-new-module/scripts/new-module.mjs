#!/usr/bin/env node
// Cria um módulo de negócio em <projeto>/modules/<nome> a partir de ../assets,
// liga o módulo ao frontend e ao backend, instala, faz o build e roda os testes.
// Se o projeto tiver o pacote de infraestrutura packages/shared, o módulo novo passa a depender dele.
// Uso: node new-module.mjs --name <nome-do-modulo> --namespace @escopo [--project <raiz>] [--skip-verify]

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOTAL = 9;
const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const NAME_RE = /^[a-z][a-z0-9-]*$/;
const SCOPE_RE = /^@[a-z0-9][a-z0-9._-]*$/;
const TS_NODE = { name: 'ts-node', version: '^10.9.2' };
const WORKSPACE = 'modules/*';

let current = 0;
function step(title) {
  current += 1;
  console.log(`\n[${current}/${TOTAL}] ${title}`);
}
function fail(reason) {
  console.error(`\nFAILED at step ${current}/${TOTAL}: ${reason}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { skipVerify: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const value = () => {
      const v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) fail(`a opção ${a} precisa de um valor`);
      i += 1;
      return v;
    };
    if (a === '--name') args.name = value();
    else if (a === '--namespace') args.namespace = value();
    else if (a === '--project') args.project = value();
    else if (a === '--skip-verify') args.skipVerify = true;
    else fail(`opção desconhecida: ${a}`);
  }
  return args;
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
// Mantém a quebra de linha que o arquivo já usa (CRLF no Windows, LF no resto).
function writeJson(file, data) {
  const eol = fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes('\r\n') ? '\r\n' : '\n';
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`.replace(/\n/g, eol));
}

// Adiciona uma chave a um objeto de dependências mantendo a ordem alfabética.
function withDependency(deps = {}, name, version) {
  return Object.fromEntries(
    Object.entries({ ...deps, [name]: version }).sort(([a], [b]) => a.localeCompare(b)),
  );
}

function run(cmd, args, cwd) {
  console.log(`$ ${cmd} ${args.join(' ')}   (em ${cwd})`);
  const env = { ...process.env };
  delete env.PORT; // um PORT herdado mudaria a porta do next
  // Os argumentos já foram validados (sem espaços nem metacaracteres); uma string única evita o DEP0190 no Windows.
  const r = spawnSync([cmd, ...args].join(' '), { cwd, stdio: 'inherit', shell: true, env });
  if (r.error) fail(`não foi possível executar ${cmd}: ${r.error.message}`);
  if (r.status !== 0) fail(`"${cmd} ${args.join(' ')}" terminou com código ${r.status}`);
}

function listAssets(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listAssets(full, base) : [path.relative(base, full)];
  });
}

const render = (text, vars) =>
  text.replaceAll('__NAMESPACE__', vars.namespace).replaceAll('__MODULE_NAME__', vars.name);

// Conteúdo final de um arquivo do módulo: o template renderizado e, no package.json,
// a dependência do pacote shared quando ele existe.
function renderFile(rel, vars) {
  const text = render(fs.readFileSync(path.join(ASSETS, rel), 'utf8'), vars);
  if (rel !== 'package.json' || !vars.shared) return text;
  const pkg = JSON.parse(text);
  pkg.dependencies = withDependency(pkg.dependencies, vars.shared, '*');
  return `${JSON.stringify(pkg, null, 2)}\n`;
}

// ---------------------------------------------------------------------------
const args = parseArgs(process.argv.slice(2));

step('Pré-verificação');
if (!args.namespace) fail('o namespace é obrigatório (ex.: --namespace @meu-projeto). Nada foi criado.');
if (!args.name) fail('o nome do módulo é obrigatório (ex.: --name auth). Nada foi criado.');
const namespace = args.namespace.startsWith('@') ? args.namespace : `@${args.namespace}`;
const name = args.name;
if (!SCOPE_RE.test(namespace)) fail(`namespace inválido: "${namespace}" (use letras minúsculas, ex.: @meu-projeto)`);
if (!NAME_RE.test(name)) fail(`nome de módulo inválido: "${name}" (use kebab-case minúsculo, ex.: auth ou user-profile)`);

const root = path.resolve(args.project ?? process.cwd());
const rootPkgFile = path.join(root, 'package.json');
const appPkgFiles = ['frontend', 'backend'].map((app) => path.join(root, 'apps', app, 'package.json'));
for (const f of [rootPkgFile, ...appPkgFiles]) {
  if (!fs.existsSync(f)) fail(`não encontrei ${f}. --project precisa apontar para a raiz do monorepo.`);
}
const rootPkg = readJson(rootPkgFile);
if (!Array.isArray(rootPkg.workspaces)) fail(`${rootPkgFile} não tem "workspaces" em formato de lista`);

const moduleDir = path.join(root, 'modules', name);
const pkgName = `${namespace}/${name}`;
if (fs.existsSync(moduleDir)) fail(`${moduleDir} já existe. A skill nunca sobrescreve um módulo.`);
for (const f of appPkgFiles) {
  const deps = readJson(f).dependencies ?? {};
  if (deps[pkgName] && deps[pkgName] !== '*') fail(`${f} já depende de ${pkgName}@${deps[pkgName]}`);
}
// Pacote de infraestrutura (packages/shared): todo módulo de negócio depende dele.
const sharedPkgFile = path.join(root, 'packages', 'shared', 'package.json');
const shared = fs.existsSync(sharedPkgFile) ? readJson(sharedPkgFile).name : undefined;
if (fs.existsSync(sharedPkgFile) && !shared) fail(`${sharedPkgFile} não tem "name". Nada foi criado.`);
if (shared === pkgName) fail(`${pkgName} já existe em packages/shared. Use outro nome. Nada foi criado.`);
console.log(`projeto: ${root}\nmódulo:  ${pkgName} -> modules/${name}`);
console.log(shared ? `shared:  o módulo vai depender de ${shared}` : 'shared:  packages/shared não existe, sem dependência');

step('Criar a pasta modules/ (se não existir) e modules/' + name);
fs.mkdirSync(path.join(root, 'modules'), { recursive: true });
fs.mkdirSync(moduleDir);

step('Copiar os arquivos do módulo a partir de assets/');
const vars = { namespace, name, shared };
const files = listAssets(ASSETS);
for (const rel of files) {
  const dest = path.join(moduleDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, renderFile(rel, vars));
  console.log(`  + modules/${name}/${rel.replaceAll('\\', '/')}`);
}

step('Garantir "modules/*" em workspaces e ts-node em devDependencies (raiz)');
if (!rootPkg.workspaces.includes(WORKSPACE)) {
  const at = rootPkg.workspaces.findIndex((w) => w.localeCompare(WORKSPACE) > 0);
  rootPkg.workspaces.splice(at === -1 ? rootPkg.workspaces.length : at, 0, WORKSPACE);
  console.log(`  workspaces: ${JSON.stringify(rootPkg.workspaces)}`);
} else console.log('  workspaces já contém modules/*');
const existingTsNode = rootPkg.devDependencies?.[TS_NODE.name];
if (!existingTsNode) {
  rootPkg.devDependencies = withDependency(rootPkg.devDependencies, TS_NODE.name, TS_NODE.version);
  console.log(`  devDependencies: + ts-node ${TS_NODE.version}`);
} else console.log(`  ts-node já está em devDependencies (${existingTsNode}), mantido`);
writeJson(rootPkgFile, rootPkg);

step(`Adicionar ${pkgName} às dependências do frontend e do backend`);
for (const f of appPkgFiles) {
  const pkg = readJson(f);
  pkg.dependencies = withDependency(pkg.dependencies, pkgName, '*');
  writeJson(f, pkg);
  console.log(`  ${path.relative(root, f)}: "${pkgName}": "*"`);
}

step('Garantir "dist/**" nas saídas do build no turbo.json');
const turboFile = path.join(root, 'turbo.json');
if (fs.existsSync(turboFile)) {
  const turbo = readJson(turboFile);
  const build = turbo.tasks?.build;
  if (build && Array.isArray(build.outputs) && !build.outputs.includes('dist/**')) {
    // Edita o texto para manter a formatação original do arquivo; se não der, reescreve o JSON.
    const text = fs.readFileSync(turboFile, 'utf8');
    const edited = text.replace(
      /("build"\s*:\s*\{[\s\S]*?"outputs"\s*:\s*\[)([\s\S]*?)(\s*\])/,
      (_, open, items, close) => `${open}${items}${items.trim() ? ', ' : ''}"dist/**"${close}`,
    );
    let textEditOk = false;
    try {
      textEditOk = JSON.parse(edited).tasks?.build?.outputs?.includes('dist/**') === true;
    } catch {
      textEditOk = false;
    }
    if (textEditOk) {
      fs.writeFileSync(turboFile, edited);
    } else {
      build.outputs.push('dist/**');
      writeJson(turboFile, turbo);
    }
    console.log('  outputs do build: + dist/**');
  } else console.log('  nada a mudar');
} else console.log('  turbo.json não encontrado, pulado');

step('Instalar as dependências (npm install na raiz)');
run('npm', ['install'], root);

step('Conferir os arquivos gerados');
for (const rel of files) {
  const expected = renderFile(rel, vars);
  if (fs.readFileSync(path.join(moduleDir, rel), 'utf8') !== expected) fail(`modules/${name}/${rel} difere do template`);
}
const linked = path.join(root, 'node_modules', ...pkgName.split('/'));
if (!fs.existsSync(path.join(linked, 'package.json'))) fail(`${pkgName} não foi linkado em node_modules`);
console.log('  arquivos e link do workspace ok');

step('Build do projeto e testes do módulo');
if (args.skipVerify) {
  console.log('  PULADO (--skip-verify): build e testes não foram executados');
} else {
  run('npm', ['run', 'build'], root);
  if (!fs.existsSync(path.join(moduleDir, 'dist', 'index.js'))) fail(`o build não gerou modules/${name}/dist/index.js`);
  run('npm', ['test', '-w', pkgName], root);
}

console.log(
  `\nSUCCESS: módulo ${pkgName} criado em modules/${name}` +
    (args.skipVerify ? ' (sem build/testes: --skip-verify)' : ', build e testes ok'),
);
