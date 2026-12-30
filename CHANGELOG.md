# Changelog

## 0.3.1 (2026-12-30)

### Fixes

- With `disableMix`, an `undefined` value in a later inline style no longer replaces an earlier value. ([#39](https://github.com/necolas/styleq/issues/39))
- Empty strings are ignored, like `null`, `undefined` and `false`. A style such as `name && styles.a` no longer slows down a cached merge when `name` is empty. The types allow empty strings too. ([#47](https://github.com/necolas/styleq/pull/47))
- The published files use ES2015 syntax, as intended for 0.3.0. If your tools or browsers need ES5, compile the package. ([#48](https://github.com/necolas/styleq/pull/48))

### Size and speed

- The runtime is 945 bytes, down from 955 (minified and Brotli-compressed). ([#49](https://github.com/necolas/styleq/pull/49))
- Merging one small compiled style, or a large number of compiled styles, is about 10% faster. ([#48](https://github.com/necolas/styleq/pull/48))

## 0.3.0 (2026-12-30)

`import` now loads an ES module, in Node, bundlers and browsers. `require` still loads a CommonJS file. ([#34](https://github.com/necolas/styleq/pull/34), [#35](https://github.com/necolas/styleq/pull/35))

### Breaking changes

- There is no default export. Replace `import styleq from 'styleq'` with `import { styleq } from 'styleq'`.
- Other files in the package, such as `styleq/dist/styleq`, can no longer be loaded directly. Load `styleq` instead.

### Good to know

- An app that loads styleq with both `import` and `require` gets two copies, each with its own cache.

## 0.2.3 (2026-12-30)

This release only changes the types. ([#32](https://github.com/necolas/styleq/pull/32))

### TypeScript

- Add types. The types file was empty, so importing the package was an error.

### Flow

- Publish the types again. They were missing from 0.2.0 to 0.2.2, so Flow may now report existing mistakes in how you call styleq. They need a version of Flow that has `Readonly` and `ReadonlyArray`, such as 0.300.
- Allow `null` as a style and as a value, and `undefined` as the value of an inline style.
- Allow any `boolean` as the value of `$$css`.
- Allow several arguments for functions created by `styleq.factory`.
- Allow `transform` to accept other types of style.

## 0.2.2 (2026-12-29)

This release makes cached merges faster. The API and the merged styles don't change. ([#27](https://github.com/necolas/styleq/pull/27))

- Merging cached compiled styles is 2 to 3.5 times as fast.
- Compiled styles stay cached when they are mixed with inline styles, even if the inline values change. These merges are 3 to 6 times as fast in our benchmarks.
- A cached style uses less than half the memory.

These have a cost:

- The runtime is 984 bytes, up from 616 (minified and Brotli-compressed).
- The first merge of a combination of compiled and inline styles is slower, as its result is now stored. The third merge makes up for it.

## 0.2.1 (2025-02-10)

- The published file uses ES5 syntax again. In 0.2.0 it had `const`, `let` and template literals.

## 0.2.0 (2025-02-07)

### Breaking changes

- `styleq/transform-localize-style` is removed. The README has [an example](https://github.com/necolas/styleq/blob/main/README.md#polyfilling-features-at-runtime) to copy into your compiler.

### New features

- The value of `$$css` can be a string, such as the file and line of the style. styleq joins these strings and returns them as a third item, after the class name and inline style. You can use it to set a `data-*` attribute for debugging. ([#24](https://github.com/necolas/styleq/pull/24))
