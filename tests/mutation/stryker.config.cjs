'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Always run from the repository root: the tests resolve their fixtures there.
const root = path.resolve(__dirname, '../..');
if (process.cwd() !== root) throw new Error('Run npm --prefix tests/mutation run mutation from the repository root.');
const runtime = path.join(__dirname, '.runtime');
fs.mkdirSync(runtime, { recursive: true });
const session = fs.mkdtempSync(path.join(runtime, 'run-'));
process.env.MT_MUTATION_SOURCE = path.join(session, 'source.json');
process.env.MT_MUTATION_PLAN = path.join(session, 'plan.json');
fs.writeFileSync(process.env.MT_MUTATION_SOURCE, JSON.stringify(fs.readFileSync('app.js', 'utf8')));

module.exports = {
  $schema: './node_modules/@stryker-mutator/core/schema/stryker-schema.json',
  // Reviewed at dd5d9f2. Recheck these ranges whenever app.js moves.
  // Keep renderer, persistence and unrelated UI code outside the mutation scope.
  mutate: [
    'app.js:17-28', // generatorLoadMargin, threePhasePower (calculator helpers)
    'app.js:1243-1247', // calcBearing, calcCoords, calcEta, calcWindComp, calcNearest
    'app.js:1250-1251', // calcSetDrift, calcWheelOver
    'app.js:1253-1253', // calcSlip
    'app.js:1256-1257', // calcGcRhumb, calcTrueWind
    'app.js:1261-1261', // calcScenarios
    'app.js:1265-1265', // updateRouteFuel (calcRouteFuel delegates here)
    'app.js:1292:562-1292', // calcEncounter only, after the weather-window binding
    'app.js:1344-1351', // calcWaveEncounter
    'app.js:1425-1446', // calculateConsumptionDraft
    'app.js:1567-1567', // calcRob
    'app.js:1572-1572', // calcEndCompare
    'app.js:1577-1577', // calcSpeedFuel
    'app.js:1579-1581', // calcFuelDensity, calcTransfer, calcBlend
    'app.js:1584-1584', // calcFuelUrea
    'app.js:1589-1589', // calcBunkOverview
    'app.js:1612-1612', // calcAnchor
    'app.js:1614-1614', // calcAirDraft
    'app.js:1616-1616', // calcUkc
    'app.js:1618-1618', // calcList
    'app.js:1620-1620', // calcFsGm
    'app.js:1622-1622', // calcTrimDraft
    'app.js:1624-1624', // calcFwa
    'app.js:1661-1661', // calcHyd
    'app.js:1663-1663', // calcAffinity
    'app.js:1665-1665', // calcPipe
    'app.js:1667-1667', // calcTankInterp
    'app.js:1670-1670', // calcFlowTime
    'app.js:1673-1674', // calcPressureHead, calcAirReceiver
    'app.js:1677-1677', // calcGenMargin
    'app.js:1679-1679', // calcChemDose
    'app.js:1692-1715', // calcNox
    'app.js:1720-1720', // calcLoTrend
    'app.js:1747-1753', // calc3p, calcVD, calcBat, calcMotor, calcPfCorr, calcTransformer, calcImbalance
    'app.js:1765-1767', // calcDST, calcBf, calcUnit
    'app.js:1768:3000-1768:5716' // calcCompass only, after the WMM suggestion UI
  ],
  mutator: {
    // Stryker 10.1.1: leave ArithmeticOperator, EqualityOperator (includes
    // relational operators), LogicalOperator and UnaryOperator enabled.
    excludedMutations: [
      'ArrayDeclaration', 'ArrowFunction', 'AssignmentOperator', 'BlockStatement',
      'BooleanLiteral', 'ConditionalExpression', 'EmptyExpression',
      'MethodExpression', 'ObjectLiteral', 'OptionalChaining', 'Regex',
      'StringLiteral', 'UpdateOperator'
    ]
  },
  testRunner: 'command',
  commandRunner: { command: 'node tests/mutation/run-tests.cjs' },
  coverageAnalysis: 'off',
  concurrency: 4, // ubuntu-latest has 4 vCPUs; ~5900 mutants x ~3.6 s / 4 = ~1.5 h
  timeoutMS: 5000,
  timeoutFactor: 1.5,
  dryRunTimeoutMinutes: 2,
  thresholds: { high: 80, low: 60, break: 0 },
  plugins: ['./tests/mutation/source-reporter.mjs'],
  reporters: ['progress', 'clear-text', 'html', 'json', 'source-shape'],
  clearTextReporter: { reportMutants: false, reportTests: false },
  htmlReporter: { fileName: 'tests/mutation/reports/mutation.html' },
  jsonReporter: { fileName: 'tests/mutation/reports/mutation.json' },
  tempDirName: 'tests/mutation/.stryker-tmp',
  ignorePatterns: ['.local-internal/**', 'docs/**', 'apps/**', 'tests/mutation/.runtime/**', 'tests/mutation/.npm-cache/**'],
  cleanTempDir: 'always'
};
