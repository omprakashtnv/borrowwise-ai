import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const enginesDir = dirname(require.resolve('@prisma/engines/package.json'));
const prismaDir = dirname(require.resolve('prisma/package.json'));
const env = { ...process.env };

// npm can install the Windows engines even when its install-script approval
// prevents Prisma from discovering/downloading them on the next command.
if (process.platform === 'win32') {
  const queryEngine = join(enginesDir, 'query_engine-windows.dll.node');
  const schemaEngine = join(enginesDir, 'schema-engine-windows.exe');
  if (existsSync(queryEngine)) env.PRISMA_QUERY_ENGINE_LIBRARY = queryEngine;
  if (existsSync(schemaEngine)) env.PRISMA_SCHEMA_ENGINE_BINARY = schemaEngine;
}

const result = spawnSync(process.execPath, [join(prismaDir, 'build', 'index.js'), 'generate'], {
  env,
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
