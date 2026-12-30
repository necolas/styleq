/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Checked by TypeScript and not run. An expected error that doesn't happen is
// reported too. Keep these tests the same as the ones in `types.js`.

import { styleq } from '../styleq.js';
import type { CompiledStyle, EitherStyle, Styles } from '../styleq.js';
// @ts-expect-error
import defaultExport from '../styleq.js';

declare const name: string;
declare const condition: boolean;
declare const css: Styles;

// React's `CSSProperties` is an interface
interface CSSProperties {
  color?: string;
  opacity?: number;
}
declare const cssProperties: CSSProperties;

const compiled = { $$css: true, color: 'color-a' };
const debug = { $$css: 'path/to/file:10', color: null };
const inline = { opacity: 1, color: 'red', margin: null, padding: undefined };

/* Styles */

styleq();
styleq(compiled, debug, inline, cssProperties, css);
styleq([compiled, [debug, [inline, cssProperties]], css], compiled);
styleq(null, undefined, false, '', [null, undefined, false, '']);
styleq(name && compiled);
styleq(condition && compiled, condition ? inline : null);

// @ts-expect-error
styleq(1);
// @ts-expect-error
styleq('a');
// @ts-expect-error
styleq(true);
// @ts-expect-error
styleq([1]);
// @ts-expect-error
styleq(() => {});
// @ts-expect-error
styleq({ $$css: true, color: 1 });
// @ts-expect-error
styleq({ $$css: true, color: undefined });
// @ts-expect-error
styleq({ $$css: true, color: ['color-a', 'color-b'] });

/* Result */

const result = styleq(compiled);
const [className, inlineStyle, debugString] = result;
className satisfies string;
inlineStyle satisfies CSSProperties | null;
debugString satisfies string;
// @ts-expect-error
className satisfies number;
// The inline style can be merged again, or replaced
styleq(inlineStyle);
result[1] = { opacity: 1 };

/* Factory */

styleq.factory()(compiled, [inline], css);
styleq.factory({})(compiled);
styleq.factory({ disableCache: true, disableMix: true })(compiled, inline);
styleq.factory({ transform: null })(compiled, inline);
styleq.factory({ transform: (style) => style })(compiled, inline);
styleq.factory({
  transform: (style) =>
    style.$$css === true ? (style satisfies CompiledStyle) : style
})(compiled, inline);

// @ts-expect-error
styleq.factory()(1);
// @ts-expect-error
styleq.factory({ unknown: true });
// @ts-expect-error
styleq.factory({ transform: (style: EitherStyle) => 1 });

/* Transform from another type of style */

type LocalizedStyle = {
  readonly $$css: boolean;
  readonly $$css$localize: boolean;
  readonly [key: string]: boolean | string[];
};

declare function localize(style: LocalizedStyle | EitherStyle): EitherStyle;

const localized = {
  $$css: true,
  $$css$localize: true,
  float: ['float-left', 'float-right']
};
const styleqWithLocalization = styleq.factory({ transform: localize });

styleqWithLocalization(localized, [compiled, inline], null);
// @ts-expect-error
styleqWithLocalization(1);
// @ts-expect-error
styleq(localized);
