/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import fs from 'fs';
import Benchmark from 'benchmark';
import yargs from 'yargs/yargs';
import { hideBin } from 'yargs/helpers';
import { createCases } from './cases.js';
import { styleq } from '../dist/styleq.js';

/**
 * CLI
 */

// run.js --outfile filename.js
const argv = yargs(hideBin(process.argv)).option('outfile', {
  alias: 'o',
  type: 'string',
  description: 'Output file',
  demandOption: false
}).argv;
const outfile = argv.outfile;

/**
 * Test helpers
 */

function createSuite(name, options) {
  const suite = new Benchmark.Suite(name);
  const test = (...args) => suite.add(...args);

  function jsonReporter(suite) {
    const benchmarks = [];

    suite.on('cycle', (event) => {
      benchmarks.push(event.target);
    });

    suite.on('error', (event) => {
      throw new Error(String(event.target.error));
    });

    suite.on('complete', () => {
      const timestamp = Date.now();
      const result = benchmarks.map((bench) => {
        if (bench.error) {
          return {
            name: bench.name,
            id: bench.id,
            error: bench.error
          };
        }

        return {
          name: bench.name,
          id: bench.id,
          samples: bench.stats.sample.length,
          deviation: bench.stats.rme.toFixed(2),
          ops: bench.hz.toFixed(bench.hz < 100 ? 2 : 0),
          timestamp
        };
      });
      options.callback(result, suite.name);
    });
  }

  jsonReporter(suite);
  return { suite, test };
}

/**
 * Test setup
 */

const aggregatedResults = {};
const options = {
  callback(data, suiteName) {
    const testResults = data.reduce((acc, test) => {
      const { name, ops } = test;
      acc[name] = ops;
      return acc;
    }, {});

    aggregatedResults[suiteName] = testResults;
  }
};

console.log('Running performance benchmark, please wait...');

Object.entries(createCases(styleq)).forEach(([group, cases]) => {
  const { suite, test } = createSuite(group, options);
  Object.entries(cases).forEach(([name, fn]) => test(name, fn));
  suite.run();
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
