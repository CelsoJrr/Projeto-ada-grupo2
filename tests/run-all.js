const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const testsDir = __dirname;
const testFiles = fs
  .readdirSync(testsDir)
  .filter((fileName) => fileName.endsWith('.test.js'))
  .sort();

for (const fileName of testFiles) {
  const filePath = path.join(testsDir, fileName);
  const result = spawnSync(process.execPath, [filePath], {
    encoding: 'utf8',
    stdio: ['ignore', 'inherit', 'pipe'],
  });

  if (result.stderr) {
    process.stderr.write(result.stderr);
  }

  const hasAssertionFailure = Boolean(result.stderr && result.stderr.includes('Assertion failed'));
  if (result.error || result.status !== 0 || hasAssertionFailure) {
    if (result.error) {
      console.error(`Erro ao executar ${fileName}:`, result.error.message);
    } else {
      console.error(`Falha em ${fileName}`);
    }
    process.exit(result.status || 1);
  }
}
