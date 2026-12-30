/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict
 */

// Checks the Flow types of the ES module. The types themselves are tested in
// `types.js`.

import { styleq } from '../styleq.mjs.flow';
import type { Styles } from '../styleq.mjs.flow';

declare const css: Styles;

styleq(css)[0] as string;
// $FlowExpectedError[incompatible-type]
styleq(1);
