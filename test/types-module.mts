/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Checks that TypeScript finds the types of the ES module, using `exports` in
// `package.json`. The types themselves are tested in `types.ts`.

import { styleq } from 'styleq';
import type { Styles } from 'styleq';
// @ts-expect-error
import defaultExport from 'styleq';

declare const css: Styles;

styleq(css)[0] satisfies string;
// @ts-expect-error
styleq(1);
