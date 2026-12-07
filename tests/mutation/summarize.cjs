'use strict';
const fs = require('node:fs');
const file = 'tests/mutation/reports/mutation.json';
if (!fs.existsSync(file)) {
  console.log('Mutation report unavailable: inspect installation/dry-run/timeout logs. No score was produced.');
  process.exit(0);
}
const report = JSON.parse(fs.readFileSync(file, 'utf8'));
const mutants = Object.entries(report.files).flatMap(([name, data]) => data.mutants.map(mutant => ({ name, ...mutant })));
const detected = mutants.filter(m => ['Killed', 'Timeout'].includes(m.status)).length;
const undetected = mutants.filter(m => ['Survived', 'NoCoverage'].includes(m.status)).length;
const total = detected + undetected;
console.log(`Mutation score: ${total ? (100 * detected / total).toFixed(2) + '%' : 'n/a'} (${detected}/${total} detected; excludes ignored and errors)`);
const survivors = mutants.filter(m => m.status === 'Survived');
console.log(`Surviving mutants: ${survivors.length}; showing up to 20 (full list in HTML/JSON artifact).`);
for (const m of survivors.slice(0, 20)) {
  // Report-schema positions are one-based (unlike the internal test plan).
  console.log(`${m.name}:${m.location.start.line}:${m.location.start.column} [${m.id}] ${m.mutatorName} -> ${JSON.stringify(m.replacement)}`);
}
