/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { fileURLToPath } from 'url';
import { transformAsync } from '@babel/core';
import { defineConfig } from 'vitest/config';

const configFile = fileURLToPath(new URL('./babel.config.js', import.meta.url));

export default defineConfig({
  plugins: [
    {
      // Vitest can't read Flow types
      name: 'babel',
      enforce: 'pre',
      transform: {
        filter: { id: /\/src\/.*\.js$/ },
        handler(code, filename) {
          return transformAsync(code, {
            configFile,
            filename,
            sourceMaps: true
          });
        }
      }
    }
  ],
  server: {
    // `package.test.js` builds these files, which would run the tests again
    watch: { ignored: ['**/dist/**'] }
  },
  test: {
    globals: true,
    include: ['test/**/*.test.js']
  }
});
