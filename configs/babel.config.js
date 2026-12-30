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
    assumptions: {
      iterableIsArray: true
    },
    presets: [
      [
        '@babel/preset-env',
        {
          exclude: ['@babel/plugin-transform-typeof-symbol'],
          targets: {
            browsers: '> 0%',
            esmodules: false,
            ie: '11'
          },
          modules: isCommonJS ? 'commonjs' : false
        }
      ],
      '@babel/preset-flow'
    ],
    plugins: ['babel-plugin-syntax-hermes-parser']
  };
}
