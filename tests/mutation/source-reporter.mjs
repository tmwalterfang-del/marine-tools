import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

// The pinned core depends on instrumenter, which supplies these Babel tools.
const require = createRequire(import.meta.url);
const instrumenterRequire = createRequire(require.resolve('@stryker-mutator/instrumenter'));
const { parseExpression } = await import(pathToFileURL(instrumenterRequire.resolve('@babel/parser')).href);
const { default: generate } = await import(pathToFileURL(instrumenterRequire.resolve('@babel/generator')).href);
const allowed = new Set(['ArithmeticOperator', 'EqualityOperator', 'LogicalOperator', 'UnaryOperator']);

export class SourceReporter {
  onMutationTestingPlanReady({ mutantPlans }) {
    const source = JSON.parse(fs.readFileSync(process.env.MT_MUTATION_SOURCE, 'utf8'));
    const starts = [0];
    for (let i = 0; i < source.length; i++) if (source[i] === '\n') starts.push(i + 1);
    const offset = ({ line, column }) => {
      if (!Number.isInteger(line) || !Number.isInteger(column) || line < 0 || column < 0 || line >= starts.length) {
        throw new Error('Invalid zero-based Stryker source location');
      }
      return starts[line] + column;
    };
    const plan = {};
    for (const { mutant } of mutantPlans) {
      if (mutant.status === 'Ignored') continue;
      if (path.resolve(mutant.fileName) !== path.resolve('app.js') || !allowed.has(mutant.mutatorName)) {
        throw new Error(`Unexpected mutation scope: ${mutant.fileName} ${mutant.mutatorName}`);
      }
      const start = offset(mutant.location.start), end = offset(mutant.location.end);
      if (start >= end || end > source.length) throw new Error(`Invalid mutation range: ${mutant.id}`);
      // Compact only printer whitespace. Preserve literal/template contents and
      // parenthesize the expression so its surrounding precedence is unchanged.
      const replacement = '(' + generate(parseExpression(mutant.replacement), { compact: true, comments: false }).code + ')';
      plan[mutant.id] = { start, end, replacement };
    }
    fs.writeFileSync(process.env.MT_MUTATION_PLAN, JSON.stringify(plan));
    console.log(`Source-shape adapter ready for ${Object.keys(plan).length} operator mutants.`);
  }
}

// A reporter plugin; Stryker's built-in command runner still executes the tests.
export const strykerPlugins = [{ kind: 'Reporter', name: 'source-shape', injectableClass: SourceReporter }];
