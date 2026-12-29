/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export type CompiledStyle = {
  readonly $$css: boolean | string;
  readonly [key: string]: boolean | string | null;
};

export type InlineStyle = {
  readonly $$css?: undefined;
  // Keeps arrays out, as `any` accepts them
  readonly [Symbol.iterator]?: undefined;
  readonly [key: string]: any;
};

export type Styles =
  | CompiledStyle
  | InlineStyle
  | false
  | ''
  | null
  | undefined
  | ReadonlyArray<Styles>;

export type StyleqOptions = {
  disableCache?: boolean;
  disableMix?: boolean;
  transform?: (
    style: CompiledStyle | InlineStyle
  ) => CompiledStyle | InlineStyle;
};

export type StyleqResult = [
  className: string,
  inlineStyle: { [key: string]: any } | null,
  debugString: string
];

export type Styleq = (styles: Styles) => StyleqResult;

export const styleq: {
  (...styles: ReadonlyArray<Styles>): StyleqResult;
  factory: (options?: StyleqOptions) => Styleq;
};
