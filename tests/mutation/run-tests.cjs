'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

if (require.main === module) {
  // Fail fast on a killed mutant; every survivor must pass all four suites.
  for (const test of [
    'tests/main-calculator-validation-20261117.cjs',
    'tests/main-calculator-properties-calcs-20261206.cjs',
    'tests/main-calculator-reference-20261117.cjs',
    'tests/main-calculator-properties-20261117.cjs'
  ]) {
    const result = spawnSync(process.execPath, ['--require', __filename, test], { stdio: 'inherit', env: process.env });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else {
  // These suites read app.js as text, some extracting complete single-line
  // handlers into VM contexts. Stryker's reformatted switch instrumentation
  // would break extraction and cannot read process.env in a browser realm.
  // Serve the original source plus exactly the active Stryker replacement,
  // in memory only. The checkout and sandbox app.js are never written here.
  const read = fs.readFileSync;
  let source = JSON.parse(read(process.env.MT_MUTATION_SOURCE, 'utf8'));
  const id = process.env.__STRYKER_ACTIVE_MUTANT__;
  if (id !== undefined) {
    const plan = JSON.parse(read(process.env.MT_MUTATION_PLAN, 'utf8'));
    const mutant = plan[id];
    if (!mutant) throw new Error(`No Stryker replacement for mutant ${id}`);
    source = source.slice(0, mutant.start) + mutant.replacement + source.slice(mutant.end);
  }
  const target = path.resolve(__dirname, '../../app.js');
  fs.readFileSync = function (file, options) {
    if (typeof file === 'string' && path.resolve(file) === target) {
      const encoding = typeof options === 'string' ? options : options?.encoding;
      return encoding ? Buffer.from(source).toString(encoding) : Buffer.from(source);
    }
    return read.apply(this, arguments);
  };
}
