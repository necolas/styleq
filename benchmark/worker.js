/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { pathToFileURL } from 'url';
import { createCases } from './cases.js';

/**
 * Times every case for one build of styleq, and prints the nanoseconds per call
 */

const warmUpTime = 100; // ms
const batchTime = 5; // ms
const batchCount = 40;

// Exported so that the calls can't be optimized away
export let result;

function timeBatch(fn, calls) {
  const start = performance.now();
  for (let i = 0; i < calls; i++) {
    result = fn();
  }
  return performance.now() - start;
}

function measure(fn) {
  // Warm up, and find how many calls fill a batch
  let calls = 64;
  let time = 0;
  for (let total = 0; total < warmUpTime; total += time) {
    if (time < batchTime / 2) {
      calls *= 2;
    }
    time = timeBatch(fn, calls);
  }
  calls = Math.max(1, Math.round((calls * batchTime) / time));

  const times = [];
  for (let i = 0; i < batchCount; i++) {
    times.push(timeBatch(fn, calls) / calls);
  }
  times.sort((a, b) => a - b);
  return times[batchCount / 2] * 1e6;
}

import(pathToFileURL(process.argv[2]).href).then(({ styleq }) => {
  const results = {};
  Object.entries(createCases(styleq)).forEach(([group, cases]) => {
    results[group] = {};
    Object.entries(cases).forEach(([name, fn]) => {
      results[group][name] = measure(fn);
    });
  });
  console.log(JSON.stringify(results));
});
