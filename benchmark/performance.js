/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import fs from 'fs';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { parseArgs } from 'util';
import { compareTimes, createReport, getMedian } from './report.js';

/**
 * CLI
 */

// performance.js --outfile results.json --rounds 10
//
// To compare the current build with another one:
// performance.js --base path/to/styleq.js --report report.md
const { values } = parseArgs({
  options: {
    base: { type: 'string' },
    outfile: { type: 'string', short: 'o' },
    report: { type: 'string' },
    rounds: { type: 'string', default: '10' }
  }
});
const { base, outfile, report } = values;
const rounds = parseInt(values.rounds, 10);
if (!(rounds > 0)) {
  throw new Error('--rounds must be a positive number');
}
if (base != null && rounds < 5) {
  throw new Error('A 99% interval needs at least 5 rounds');
}
if (report != null && base == null) {
  throw new Error('--report needs a --base to compare with');
}

/**
 * Run the cases
 *
 * The same code can settle at a different speed each time that Node starts, so
 * every round is a new process. The result is the median of all the rounds.
 */

const patch = fileURLToPath(new URL('../dist/styleq.js', import.meta.url));
const worker = fileURLToPath(new URL('./worker.js', import.meta.url));

function run(file) {
  return JSON.parse(execFileSync(process.execPath, [worker, file]));
}

console.log('Running performance benchmark, please wait...');

const baseRounds = [];
const patchRounds = [];
for (let i = 0; i < rounds; i++) {
  // Alternate which build goes first, as the speed of the machine can drift
  if (base != null && i % 2 === 0) {
    baseRounds.push(run(base));
  }
  patchRounds.push(run(patch));
  if (base != null && i % 2 === 1) {
    baseRounds.push(run(base));
  }
}

const aggregatedResults = {};
Object.keys(patchRounds[0]).forEach((group) => {
  aggregatedResults[group] = {};
  Object.keys(patchRounds[0][group]).forEach((name) => {
    const getTimes = (results) => results.map((result) => result[group][name]);
    aggregatedResults[group][name] =
      base != null
        ? compareTimes(getTimes(baseRounds), getTimes(patchRounds))
        : getMedian(getTimes(patchRounds));
  });
});

/**
 * Print results
 */

const aggregatedResultsString = JSON.stringify(aggregatedResults, null, 2);

// Print / Write results
const now = new Date();
const year = now.getFullYear();
const month = String(now.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
const day = String(now.getDate()).padStart(2, '0');
const hours = String(now.getHours()).padStart(2, '0');
const minutes = String(now.getMinutes()).padStart(2, '0');
const timestamp = `${year}${month}${day}-${hours}${minutes}`;

const dirpath = `${process.cwd()}/logs`;
const filepath = `${dirpath}/perf-${timestamp}.json`;
if (!fs.existsSync(dirpath)) {
  fs.mkdirSync(dirpath);
}
const outpath = outfile || filepath;
fs.writeFileSync(outpath, `${aggregatedResultsString}\n`);

if (base != null) {
  const markdown = createReport(aggregatedResults);
  if (report != null) {
    fs.writeFileSync(report, `${markdown}\n`);
  }
  console.log(markdown);
} else {
  console.log(aggregatedResultsString);
}
console.log('Results written to', outpath);
