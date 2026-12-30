/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { execFileSync, execSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

// Builds the package, installs the files that would be published, and loads
// them in Node. Vitest isn't used to load them, as it has its own module loader.

const root = fileURLToPath(new URL('..', import.meta.url));
let dir;

function run(filename, code) {
  const file = path.join(dir, filename);
  fs.writeFileSync(file, code);
  return JSON.parse(execFileSync(process.execPath, [file], { cwd: dir }));
}

const getResults = `
  const a = { $$css: true, display: 'display-a' };
  const b = { $$css: true, display: 'display-b' };
  const results = [
    styleq([a, b], { opacity: 1 }),
    styleq.factory({ disableMix: true })(a, { display: null })
  ];
`;
const expectedResults = [
  ['display-b', { opacity: 1 }, ''],
  ['display-a', { display: null }, '']
];

describe('package', () => {
  beforeAll(() => {
    execSync('npm run build', { cwd: root, stdio: 'pipe' });
    dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'styleq-')));

    // Install from a copy that has no scripts. npm runs `prepare` when it packs
    // a directory, even with `--ignore-scripts`, and that needs the dev
    // dependencies, which aren't copied.
    const copy = path.join(dir, 'copy');
    const ignored = ['.git', 'node_modules'].map((x) => path.join(root, x));
    fs.cpSync(root, copy, {
      filter: (source) => !ignored.includes(source),
      recursive: true
    });
    const packageJson = JSON.parse(
      fs.readFileSync(path.join(root, 'package.json'))
    );
    delete packageJson.scripts;
    fs.writeFileSync(
      path.join(copy, 'package.json'),
      JSON.stringify(packageJson)
    );
    fs.writeFileSync(path.join(dir, 'package.json'), '{ "private": true }');
    // `--install-links` packs the copy rather than linking to it.
    // `--no-dry-run` is for when `npm pack --dry-run` runs these tests.
    execSync(
      'npm install ./copy --install-links --no-dry-run --offline --no-audit --no-fund',
      { cwd: dir, stdio: 'pipe' }
    );
  }, 60000);

  afterAll(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('import loads the ES module', () => {
    const { exportNames, results } = run(
      'import.mjs',
      `
        import * as exports from 'styleq';
        import { styleq } from 'styleq';
        ${getResults}
        const exportNames = Object.keys(exports);
        console.log(JSON.stringify({ exportNames, results }));
      `
    );
    // There would also be a default export if this was the CommonJS file
    expect(exportNames).toEqual(['styleq']);
    expect(results).toEqual(expectedResults);
  });

  test('require loads the CommonJS file', () => {
    const { filename, results } = run(
      'require.cjs',
      `
        const { styleq } = require('styleq');
        ${getResults}
        const filename = require.resolve('styleq');
        console.log(JSON.stringify({ filename, results }));
      `
    );
    expect(path.relative(dir, filename)).toBe(
      path.join('node_modules', 'styleq', 'dist', 'cjs', 'styleq.js')
    );
    expect(results).toEqual(expectedResults);
  });

  test('require has TypeScript types', () => {
    fs.writeFileSync(
      path.join(dir, 'types.cts'),
      `
        import { styleq } from 'styleq';
        import type { Styles } from 'styleq';
        declare const css: Styles;
        const className: string = styleq(css)[0];
        // @ts-expect-error
        styleq(1);
      `
    );
    const tsc = path.join(root, 'node_modules', 'typescript', 'bin', 'tsc');
    const args = '--noEmit --strict --module node16 --target es2020 types.cts';
    // Throws if there are type errors
    execFileSync(process.execPath, [tsc, ...args.split(' ')], { cwd: dir });
  });

  test('package.json can be loaded', () => {
    const { name } = run(
      'package.cjs',
      "console.log(JSON.stringify(require('styleq/package.json')));"
    );
    expect(name).toBe('styleq');
  });
});
