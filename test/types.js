/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict
 */

// Checked by Flow and not run. An expected error that doesn't happen is
// reported too. Keep these tests the same as the ones in `types.ts`.

import { styleq } from '../styleq.js.flow';
import type { EitherStyle, InlineStyle, Styles } from '../styleq.js.flow';

declare const name: string;
declare const condition: boolean;
declare const css: Styles | void;

const compiled = { $$css: true, color: 'color-a' };
const debug = { $$css: 'path/to/file:10', color: null };
const inline = { opacity: 1, color: 'red', margin: null, padding: undefined };

/* Styles */

styleq();
styleq(compiled, debug, inline, css);
styleq([compiled, [debug, [inline]], css], compiled);
styleq(null, undefined, false, '', [null, undefined, false, '']);
styleq(name && compiled);
styleq(condition && compiled, condition ? inline : null);

// $FlowExpectedError[incompatible-type]
styleq(1);
// $FlowExpectedError[incompatible-type]
styleq('a');
// $FlowExpectedError[incompatible-type]
styleq(true);
// $FlowExpectedError[incompatible-type]
styleq([1]);
// $FlowExpectedError[incompatible-type]
styleq(() => {});
// $FlowExpectedError[incompatible-type]
styleq({ $$css: true, color: 1 });
// $FlowExpectedError[incompatible-type]
styleq({ $$css: true, color: undefined });
// $FlowExpectedError[incompatible-type]
styleq({ $$css: true, color: ['color-a', 'color-b'] });

/* Result */

const [className, inlineStyle, debugString] = styleq(compiled);
className as string;
inlineStyle as InlineStyle | null;
debugString as string;
// $FlowExpectedError[incompatible-type]
className as number;
// The inline style can be merged again
styleq(inlineStyle);

/* Factory */

styleq.factory()(compiled, [inline], css);
styleq.factory({})(compiled);
styleq.factory({ disableCache: true, disableMix: true })(compiled, inline);
styleq.factory({ transform: null })(compiled, inline);
styleq.factory({ transform: (style) => style })(compiled, inline);

// $FlowExpectedError[incompatible-type]
styleq.factory()(1);
// $FlowExpectedError[incompatible-type]
styleq.factory({ unknown: true });
// $FlowExpectedError[incompatible-type]
styleq.factory({ transform: (style: EitherStyle) => 1 });

/* Transform from another type of style */

type LocalizedStyle = Readonly<{
  $$css: true,
  $$css$localize: true,
  [key: string]: true | [string, string]
}>;

declare function localize(style: LocalizedStyle | EitherStyle): EitherStyle;

const localized: LocalizedStyle = {
  $$css: true,
  $$css$localize: true,
  float: ['float-left', 'float-right']
};
const styleqWithLocalization = styleq.factory({ transform: localize });

styleqWithLocalization(localized, [compiled, inline], null);
// $FlowExpectedError[incompatible-type]
styleqWithLocalization(1);
// $FlowExpectedError[incompatible-type]
styleq(localized);
