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

/**
 * CLI
 */

// performance.js --outfile filename.js --rounds 10
const { values } = parseArgs({
  options: {
    outfile: { type: 'string', short: 'o' },
    rounds: { type: 'string', default: '10' }
  }
});
const outfile = values.outfile;
const rounds = parseInt(values.rounds, 10);
if (!(rounds > 0)) {
  throw new Error('--rounds must be a positive number');
}

/**
 * Run the cases
 *
 * The same code can settle at a different speed each time that Node starts, so
 * every round is a new process. The result is the median of all the rounds.
 */

const build = fileURLToPath(new URL('../dist/styleq.js', import.meta.url));
const worker = fileURLToPath(new URL('./worker.js', import.meta.url));

function runWorker(file) {
  return JSON.parse(execFileSync(process.execPath, [worker, file]));
}

function getMedian(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  return (sorted[Math.ceil(middle) - 1] + sorted[Math.floor(middle)]) / 2;
}

console.log('Running performance benchmark, please wait...');

const samples = [];
for (let i = 0; i < rounds; i++) {
  samples.push(runWorker(build));
}

const aggregatedResults = {};
Object.keys(samples[0]).forEach((group) => {
  aggregatedResults[group] = {};
  Object.keys(samples[0][group]).forEach((name) => {
    const times = samples.map((sample) => sample[group][name]);
    aggregatedResults[group][name] = Number(getMedian(times).toFixed(1));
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

console.log(aggregatedResultsString);
console.log('Results written to', outpath);
