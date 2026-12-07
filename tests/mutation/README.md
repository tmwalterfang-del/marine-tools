# Nightly calculator mutation testing

This informational job runs at 03:47 UTC and on manual dispatch. It has no PR or
push trigger, a zero score threshold, and job-level `continue-on-error`. Failures
are still visible in step logs. Actions and the Stryker core version are pinned.

From the repository root, Claude should run the following with Node 22 on Linux
(or WSL), matching the workflow dependency installation:

```sh
npm install --prefix tests/mutation --no-package-lock --no-audit --no-fund
npm install --prefix /tmp/students-dom --no-audit --no-fund jsdom@26.1.0 fast-check@4.10.2
NODE_PATH=/tmp/students-dom/node_modules npm --prefix tests/mutation run mutation:dry-run
```

The dry run must exit zero, discover a nonzero number of mutants and pass all
four existing suites. This checks configuration, plugin loading, sandbox fixture
availability and the command runner without testing mutants. To test activation
as well, run a small real mutation pass before the first full nightly run:

```sh
NODE_PATH=/tmp/students-dom/node_modules npm --prefix tests/mutation run mutation -- --mutate app.js:1347-1347
node tests/mutation/summarize.cjs
```

This range includes wave frequency `2 * pi / period`, which the stationary-wave
reference case should kill when changed to multiplication. Inspect the JSON/HTML
results to confirm activation; a dry run alone cannot prove that mutants activate.
The full run uses `npm --prefix tests/mutation run mutation` with the same
`NODE_PATH`. Reports are `tests/mutation/reports/mutation.html` and `mutation.json`.

Only calculator handler/helper ranges in `app.js` are mutated. Ranges are tied to
commit `dd5d9f2`; review them when the file moves, especially the two column ranges
that exclude neighbouring UI bindings. The command runner cannot measure coverage:
`Survived` means the selected suites passed, including for an unexercised mutant.
Equivalent mutants and presentation-only operator changes can also survive.

Two existing suites extract single-line handlers from source text into VM
contexts. Stryker's formatted mutation switches break that extraction and browser
realms cannot see the command runner's environment variable. The `source-shape`
reporter saves Stryker's actual zero-based mutation plan; `run-tests.cjs` preloads
an in-memory `app.js` read adapter in each test process. It applies exactly one
active replacement (with expression parentheses and compact printer whitespace),
or the original source for the dry run. It changes no assertions or app files.
The reporter uses Babel tools supplied by the pinned Stryker instrumenter.

Concurrency is two. Each mutant gets 1.5 times the initial run duration plus five
seconds; the initial run has a two-minute limit. Fail-fast suite ordering aims for
about an hour, with a 90-minute workflow ceiling. Actual completion time needs a
full Ubuntu run. If setup fails or the job times out before reports are written,
the summary explicitly reports no score and artifact upload warns about missing
files. Such a run is incomplete, not evidence of a good mutation score.
