/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export default function (api) {
  // Set by `--env-name commonjs`
  const isCommonJS = api.env('commonjs');

  return {
    presets: [
      [
        '@babel/preset-env',
        {
          // Browsers that support ES modules, for both builds
          targets: { esmodules: true },
          modules: isCommonJS ? 'commonjs' : false
        }
      ],
      '@babel/preset-flow'
    ],
    plugins: ['babel-plugin-syntax-hermes-parser']
  };
}
