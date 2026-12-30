/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import * as hermes from 'hermes-eslint';

export default defineConfig([
  globalIgnores(['coverage/', 'dist/', 'logs/']),
  {
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: { parser: hermes },
    rules: {
      'default-case': ['error', { commentPattern: '^no default$' }],
      eqeqeq: ['error', 'allow-null'],
      'new-cap': ['error', { newIsCap: true, capIsNew: false }],
      'no-alert': 'warn',
      'no-array-constructor': 'error',
      'no-caller': 'error',
      'no-eval': 'error',
      'no-extend-native': 'error',
      'no-extra-bind': 'error',
      'no-implied-eval': 'error',
      'no-inner-declarations': ['error', 'functions'],
      'no-iterator': 'error',
      'no-label-var': 'error',
      'no-labels': 'error',
      'no-lone-blocks': 'error',
      'no-loop-func': 'error',
      'no-multi-str': 'error',
      'no-new': 'error',
      'no-new-func': 'error',
      'no-new-wrappers': 'error',
      'no-object-constructor': 'error',
      'no-octal-escape': 'error',
      'no-proto': 'error',
      'no-return-assign': ['error', 'except-parens'],
      'no-script-url': 'error',
      'no-self-compare': 'error',
      'no-sequences': 'error',
      'no-throw-literal': 'error',
      // Flow's built-in types look undefined to this rule
      'no-undef': 'off',
      'no-undef-init': 'error',
      'no-unmodified-loop-condition': 'error',
      'no-unneeded-ternary': ['error', { defaultAssignment: false }],
      'no-unused-vars': ['error', { args: 'none' }],
      'no-useless-call': 'error',
      'no-useless-computed-key': 'error',
      'no-useless-concat': 'error',
      'no-useless-constructor': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      radix: 'error',
      yoda: 'error'
    }
  }
]);
