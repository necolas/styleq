/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

'use strict';

module.exports = function (api) {
  // Set by `--env-name module`
  const isModule = api.env('module');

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
          modules: isModule ? false : 'commonjs'
        }
      ],
      '@babel/preset-flow'
    ],
    plugins: ['babel-plugin-syntax-hermes-parser']
  };
};
