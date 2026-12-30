/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Keep these types the same as the ones in `styleq.js.flow`

export type CompiledStyle = {
  // `false` isn't valid, but TypeScript infers `boolean` for `{ $$css: true }`
  readonly $$css: boolean | string;
  // `null` removes the class name of an earlier style. `boolean` isn't valid,
  // but this has to include the type of `$$css`.
  readonly [key: string]: boolean | string | null;
};

export type InlineStyle = {
  readonly $$css?: undefined;
  // Excludes arrays and functions, which `any` would allow
  readonly length?: undefined;
  // `null` removes the value of an earlier style, and `undefined` is ignored.
  // Interfaces, such as React's `CSSProperties`, are only allowed by `any`.
  readonly [key: string]: any;
};

export type EitherStyle = CompiledStyle | InlineStyle;

export type StylesArray<T> = T | ReadonlyArray<StylesArray<T>>;
export type Style<T = EitherStyle> = StylesArray<
  T | false | '' | null | undefined
>;
export type Styles = Style;

// `transform` can accept other types of style, if it returns one of the above
export type StyleqOptions<T = EitherStyle> = {
  disableCache?: boolean;
  disableMix?: boolean;
  transform?: ((style: T) => EitherStyle) | null;
};

export type StyleqResult = [
  className: string,
  inlineStyle: { [key: string]: any } | null,
  debugString: string
];
export type Styleq<T = EitherStyle> = (
  ...styles: ReadonlyArray<Style<T>>
) => StyleqResult;

export type IStyleq = {
  (...styles: ReadonlyArray<Styles>): StyleqResult;
  factory: <T = EitherStyle>(options?: StyleqOptions<T>) => Styleq<T>;
};

export const styleq: IStyleq;
