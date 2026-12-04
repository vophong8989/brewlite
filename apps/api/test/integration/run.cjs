// Dedicated integration runner. Never reads .env for the database target.
const { spawnSync } = require('node:child_process');
const { randomBytes, randomUUID } = require('node:crypto');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const root = path.resolve(__dirname, '../..');
const name = 'brewlite-integration-db';
const label = 'brewlite.integration';
const local = process.argv.includes('--local');
const env = { ...process.env };
const localUrl = 'postgresql://brewlite:brewlite_integration_local@127.0.0.1:55433/brewlite_integration?schema=public';
let managed = false;
function docker(args, quiet = false) {
  const r = spawnSync('docker', args, { encoding: 'utf8', timeout: 120000, stdio: quiet ? 'pipe' : 'inherit' });
  if (r.error || r.status !== 0) throw Error(`Docker ${args[0]} failed (${r.status ?? 'spawn error'})`);
  return r.stdout;
}
function inspect() {
  const r = spawnSync('docker', ['inspect', name], { encoding: 'utf8', timeout: 10000 });
  if (r.error) throw Error('Docker unavailable');
  if (r.status !== 0) return null;
  return JSON.parse(r.stdout)[0];
}
function verifyContainer(info) {
  const bindings = info?.HostConfig?.PortBindings?.['5432/tcp'];
  if (info?.Config?.Labels?.[label] !== 'v1' || info.Config.Image !== 'postgres:16-alpine' ||
      bindings?.length !== 1 || bindings[0].HostIp !== '127.0.0.1' || bindings[0].HostPort !== '55433' ||
      !['POSTGRES_USER=brewlite', 'POSTGRES_DB=brewlite_integration', 'POSTGRES_PASSWORD=brewlite_integration_local'].every(v => info.Config.Env?.includes(v))) {
    throw Error('Existing container is not the dedicated integration container; no changes made');
  }
}
function validateUrl(raw) {
  if (!raw) throw Error('Set BREWLITE_INTEGRATION_DATABASE_URL or use --local');
  const u = new URL(raw);
  const validPort = local ? u.port === '55433' : ['5432', '55433'].includes(u.port);
  if (!['postgresql:', 'postgres:'].includes(u.protocol) || !['127.0.0.1', 'localhost'].includes(u.hostname) ||
      !validPort || u.pathname !== '/brewlite_integration' || u.searchParams.get('schema') !== 'public' ||
      [...u.searchParams.keys()].some(k => k !== 'schema') || u.hash) throw Error('Unsafe integration database URL');
  return raw;
}
function run(script, args = []) {
  const r = spawnSync(process.execPath, [path.join(root, 'node_modules', script), ...args], { cwd: root, env, stdio: 'inherit' });
  if (r.error || r.status !== 0) throw Error(`${script} failed (exit ${r.status ?? 'spawn error'})`);
}
async function main() {
  env.DATABASE_URL = validateUrl(local ? localUrl : env.BREWLITE_INTEGRATION_DATABASE_URL);
  env.NODE_ENV = 'test';
  env.JWT_SECRET = randomBytes(48).toString('hex');
  env.JWT_EXPIRES_IN = '1h';
  env.PAYMENT_ALLOW_SIMULATE = 'true';
  env.CORS_ORIGIN = 'http://localhost:3000';
  env.BREWLITE_INTEGRATION_ACTIVE = '1';
  env.BREWLITE_INTEGRATION_DOCKER = local ? name : '';
  env.SEED_STAFF_EMAIL = `  Integration-Staff-${randomUUID()}@EXAMPLE.COM  `;
  env.SEED_MANAGER_EMAIL = `  Integration-Manager-${randomUUID()}@EXAMPLE.COM  `;
  env.SEED_STAFF_PASSWORD = `Test1-${randomUUID()}`;
  env.SEED_MANAGER_PASSWORD = `Test1-${randomUUID()}`;
  if (local) {
    let info = inspect();
    if (!info) {
      docker(['run', '-d', '--name', name, '--label', `${label}=v1`, '-p', '127.0.0.1:55433:5432',
        '-e', 'POSTGRES_USER=brewlite', '-e', 'POSTGRES_PASSWORD=brewlite_integration_local',
        '-e', 'POSTGRES_DB=brewlite_integration', 'postgres:16-alpine']);
      info = inspect();
    }
    verifyContainer(info);
    managed = true;
    if (!info.State.Running) docker(['start', name]);
    let ready = false;
    for (let i = 0; i < 60; i++) {
      const r = spawnSync('docker', ['exec', name, 'pg_isready', '-h', '127.0.0.1', '-U', 'brewlite', '-d', 'brewlite_integration'], { stdio: 'ignore', timeout: 5000 });
      if (r.status === 0) { ready = true; break; }
      await delay(1000);
    }
    if (!ready) throw Error('Dedicated PostgreSQL did not become ready');
  }
  console.log(`Integration target: brewlite_integration (${local ? 'dedicated Docker 55433' : 'external test service'})`);
  run('prisma/build/index.js', ['migrate', 'deploy']);
  run('ts-node/dist/bin.js', ['prisma/seed.ts']);
  run('@nestjs/cli/bin/nest.js', ['build']);
  run('jest/bin/jest.js', ['--config', 'jest.integration.config.cjs', '--runInBand']);
  console.log('INTEGRATION COMPLETE');
}
main().catch(error => { console.error('INTEGRATION FAILED:', error.message); process.exitCode = 1; }).finally(() => {
  if (managed) {
    try { const info = inspect(); verifyContainer(info); if (!info.State.Running) docker(['start', name]); }
    catch (error) { console.error('Dedicated database recovery failed:', error.message); process.exitCode = 1; }
  }
});
