/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import v8 from 'v8';
import vm from 'vm';
import { vi } from 'vitest';
import { styleq } from '../src/styleq.js';

const styleqNoCache = styleq.factory({ disableCache: true });
const styleqNoMix = styleq.factory({ disableMix: true });

function stringifyInlineStyle(inlineStyle) {
  let str = '';
  Object.keys(inlineStyle).forEach((prop) => {
    const value = inlineStyle[prop];
    str += `${prop}:${value};`;
  });
  return str;
}

describe('styleq()', () => {
  describe('invalid values', () => {
    beforeAll(() => {
      vi.spyOn(global.console, 'error').mockImplementation((msg) => {
        throw new Error(msg);
      });
    });
    afterAll(() => {
      global.console.error.mockRestore();
    });

    test('warns if extracted property values are not strings or null', () => {
      expect(() => styleq({ $$css: true, a: 1 })).toThrow();
      expect(() => styleq({ $$css: true, a: undefined })).toThrow();
      expect(() => styleq({ $$css: true, a: false })).toThrow();
      expect(() => styleq({ $$css: true, a: true })).toThrow();
      expect(() => styleq({ $$css: true, a: {} })).toThrow();
      expect(() => styleq({ $$css: true, a: [] })).toThrow();
      expect(() => styleq({ $$css: true, a: new Date() })).toThrow();
    });
  });

  test('combines different class names', () => {
    const style = { $$css: true, a: 'aaa', b: 'bbb' };
    expect(styleqNoCache(style)[0]).toBe('aaa bbb');
    expect(styleq(style)[0]).toBe('aaa bbb');
  });

  test('combines different class names in order', () => {
    const a = { $$css: true, a: 'a', ':focus$aa': 'focus$aa' };
    const b = { $$css: true, b: 'b' };
    const c = { $$css: true, c: 'c', ':focus$cc': 'focus$cc' };
    expect(styleqNoCache([a, b, c])[0]).toBe('a focus$aa b c focus$cc');
    expect(styleq([a, b, c])[0]).toBe('a focus$aa b c focus$cc');
  });

  test('dedupes class names for the same key', () => {
    const a = { $$css: true, backgroundColor: 'backgroundColor-a' };
    const b = { $$css: true, backgroundColor: 'backgoundColor-b' };
    const c = { $$css: true, backgroundColor: 'backgoundColor-c' };
    expect(styleqNoCache([a, b])[0]).toEqual('backgoundColor-b');
    expect(styleq([a, b])[0]).toEqual('backgoundColor-b');
    // Tests memoized result of [a,b] is correct
    expect(styleq([c, a, b])[0]).toEqual('backgoundColor-b');
  });

  test('dedupes class names with "null" value', () => {
    const a = { $$css: true, backgroundColor: 'backgroundColor-a' };
    const b = { $$css: true, backgroundColor: null };
    expect(styleqNoCache([a, b])[0]).toEqual('');
    expect(styleq([a, b])[0]).toEqual('');
  });

  test('ignores empty values', () => {
    const a = { $$css: 'a', x: 'x-a' };
    const b = { $$css: 'b', y: 'y-b' };
    const transform = vi.fn((style) => style);
    [
      styleq,
      styleqNoCache,
      styleqNoMix,
      styleq.factory({ transform }),
      styleq.factory({ disableMix: true, transform })
    ].forEach((merge) => {
      [null, undefined, false, ''].forEach((empty) => {
        // The second merge uses the cached class names
        for (let i = 0; i < 2; i++) {
          expect(merge(empty)).toEqual(['', null, '']);
          expect(merge(empty, a, [empty, b, empty], empty)).toEqual([
            'x-a y-b',
            null,
            'a; b'
          ]);
          expect(merge(a, empty, { z: 1 }, empty)).toEqual([
            'x-a',
            { z: 1 },
            'a'
          ]);
        }
        expect(transform).not.toHaveBeenCalledWith(empty);
      });
    });
  });

  test('dedupes class names in complex merges', () => {
    const styles = {
      a: {
        $$css: true,
        backgroundColor: 'backgroundColor-a',
        borderColor: 'borderColor-a',
        borderStyle: 'borderStyle-a',
        borderWidth: 'borderWidth-a',
        boxSizing: 'boxSizing-a',
        display: 'display-a',
        listStyle: 'listStyle-a',
        marginTop: 'marginTop-a',
        marginEnd: 'marginEnd-a',
        marginBottom: 'marginBottom-a',
        marginStart: 'marginStart-a',
        paddingTop: 'paddingTop-a',
        paddingEnd: 'paddingEnd-a',
        paddingBottom: 'paddingBottom-a',
        paddingStart: 'paddingStart-a',
        textAlign: 'textAlign-a',
        textDecoration: 'textDecoration-a',
        whiteSpace: 'whiteSpace-a',
        wordWrap: 'wordWrap-a',
        zIndex: 'zIndex-a'
      },
      b: {
        $$css: true,
        cursor: 'cursor-b',
        touchAction: 'touchAction-b'
      },
      c: {
        $$css: true,
        outline: 'outline-c'
      },
      d: {
        $$css: true,
        cursor: 'cursor-d',
        touchAction: 'touchAction-d'
      },
      e: {
        $$css: true,
        textDecoration: 'textDecoration-e',
        ':focus$textDecoration': 'focus$textDecoration-e'
      },
      f: {
        $$css: true,
        backgroundColor: 'backgroundColor-f',
        color: 'color-f',
        cursor: 'cursor-f',
        display: 'display-f',
        marginEnd: 'marginEnd-f',
        marginStart: 'marginStart-f',
        textAlign: 'textAlign-f',
        textDecoration: 'textDecoration-f',
        ':focus$color': 'focus$color-f',
        ':focus$textDecoration': 'focus$textDecoration-f',
        ':active$transform': 'active$transform-f',
        ':active$transition': 'active$transition-f'
      },
      g: {
        $$css: true,
        display: 'display-g',
        width: 'width-g'
      },
      h: {
        $$css: true,
        ':active$transform': 'active$transform-h'
      }
    };

    // This tests that repeat results are the same, and that memoized chunks
    // are correctly recorded. The second test reuses chunks from the first.

    // ONE
    const one = [
      styles.a,
      false,
      [
        styles.b,
        false,
        styles.c,
        [styles.d, false, styles.e, false, [styles.f, styles.g], [styles.h]]
      ]
    ];
    const oneValue = styleq(one)[0];
    const oneRepeat = styleq(one)[0];
    // Check the memoized result is correct
    expect(oneValue).toEqual(oneRepeat);
    expect(oneValue).toMatchInlineSnapshot(
      `"borderColor-a borderStyle-a borderWidth-a boxSizing-a listStyle-a marginTop-a marginBottom-a paddingTop-a paddingEnd-a paddingBottom-a paddingStart-a whiteSpace-a wordWrap-a zIndex-a outline-c touchAction-d backgroundColor-f color-f cursor-f marginEnd-f marginStart-f textAlign-f textDecoration-f focus$color-f focus$textDecoration-f active$transition-f display-g width-g active$transform-h"`
    );

    // TWO
    const two = [
      styles.d,
      false,
      [
        styles.c,
        false,
        styles.b,
        [styles.a, false, styles.e, false, [styles.f, styles.g], [styles.h]]
      ]
    ];
    const twoValue = styleq(two)[0];
    const twoRepeat = styleq(two)[0];
    // Check the memoized result is correct
    expect(twoValue).toEqual(twoRepeat);
    expect(twoValue).toMatchInlineSnapshot(
      `"outline-c touchAction-b borderColor-a borderStyle-a borderWidth-a boxSizing-a listStyle-a marginTop-a marginBottom-a paddingTop-a paddingEnd-a paddingBottom-a paddingStart-a whiteSpace-a wordWrap-a zIndex-a backgroundColor-f color-f cursor-f marginEnd-f marginStart-f textAlign-f textDecoration-f focus$color-f focus$textDecoration-f active$transition-f display-g width-g active$transform-h"`
    );
  });

  test('dedupes inline styles', () => {
    const [, inlineStyle] = styleq([{ a: 'a' }, { a: 'aa' }]);
    expect(inlineStyle).toEqual({ a: 'aa' });
    const [, inlineStyle2] = styleq([{ a: 'a' }, { a: null }]);
    expect(inlineStyle2).toEqual(null);
  });

  test('dedupes inline styles named like object methods', () => {
    const [, inlineStyle] = styleq([{ a: 'a', toString: 'b' }, { a: 'aa' }]);
    expect(Object.entries(inlineStyle)).toEqual([
      ['toString', 'b'],
      ['a', 'aa']
    ]);
  });

  test('preserves order of stringified inline style', () => {
    const [, inlineStyle] = styleq([{ font: 'inherit', fontSize: 12 }]);
    const str = stringifyInlineStyle(inlineStyle);
    expect(str).toMatchInlineSnapshot(`"font:inherit;fontSize:12;"`);

    const [, inlineStyle2] = styleq([{ font: 'inherit' }, { fontSize: 12 }]);
    const str2 = stringifyInlineStyle(inlineStyle2);
    expect(str2).toMatchInlineSnapshot(`"font:inherit;fontSize:12;"`);
  });

  test('dedupes class names and inline styles', () => {
    const a = { $$css: true, a: 'a', ':focus$a': 'focus$a' };
    const b = { $$css: true, b: 'b' };
    const binline = { b: 'b', bb: null };
    const binlinealt = { b: null };

    const [className1, inlineStyle1] = styleq([a, b, binline]);
    expect(className1).toBe('a focus$a');
    expect(inlineStyle1).toEqual({ b: 'b' });

    const [className2, inlineStyle2] = styleq([a, binline, b]);
    expect(className2).toBe('a focus$a b');
    expect(inlineStyle2).toEqual(null);

    const [className3, inlineStyle3] = styleq([a, b, binlinealt]);
    expect(className3).toBe('a focus$a');
    expect(inlineStyle3).toEqual(null);
  });

  // Inline styles override class names in CSS, whatever order the styles were
  // passed in. So when styles are mixed, a property must never be left in both
  // the className and the inline style.
  describe('mixing compiled and inline styles', () => {
    const a = { $$css: 'a', x: 'x-a', y: 'y-a' };
    const b = { $$css: 'b', y: 'y-b', z: 'z-b' };
    const i = { y: 'y-i', w: 'w-i' };

    // toEqual ignores the order of keys, but the order affects CSS precedence
    const merge = (fn, styles) => {
      const [className, inlineStyle, debugString] = fn(styles);
      return [
        className,
        inlineStyle && Object.entries(inlineStyle),
        debugString
      ];
    };

    const w = ['w', 'w-i'];
    const y = ['y', 'y-i'];
    const cases = [
      ['a, b, inline', [a, b, i], ['x-a z-b', [y, w], 'a; b']],
      ['a, inline, b', [a, i, b], ['x-a y-b z-b', [w], 'a; b']],
      ['inline, a, b', [i, a, b], ['x-a y-b z-b', [w], 'a; b']],
      ['b, a, inline', [b, a, i], ['z-b x-a', [y, w], 'b; a']],
      ['b, inline, a', [b, i, a], ['z-b x-a y-a', [w], 'b; a']],
      ['inline, b, a', [i, b, a], ['z-b x-a y-a', [w], 'b; a']],
      ['inline, a, inline', [i, a, i], ['x-a', [y, w], 'a']]
    ];

    test.each(cases)('%s', (_, styles, expected) => {
      // The same result is expected with a cold cache, a warm cache, and when
      // the cache was filled by merging the compiled styles on their own.
      expect(merge(styleqNoCache, styles)).toEqual(expected);
      for (let n = 0; n < 5; n++) {
        expect(merge(styleq, styles)).toEqual(expected);
        styleq(styles.filter((style) => style !== i));
      }
      // Inline styles must not affect the cached compiled styles
      expect(styleq([a, b])[0]).toBe('x-a y-b z-b');
      expect(styleq([b, a])[0]).toBe('z-b x-a y-a');
    });

    test('only properties with the same name are deduped', () => {
      // Compilers are responsible for expanding shortform properties
      const longform = { $$css: true, marginTop: 'marginTop-c' };
      expect(styleq({ margin: 5 }, longform)).toEqual([
        'marginTop-c',
        { margin: 5 },
        ''
      ]);
    });

    test('"null" removes earlier styles and "undefined" is ignored', () => {
      for (let n = 0; n < 5; n++) {
        expect(styleq(a, { x: null })).toEqual(['y-a', null, 'a']);
        expect(styleq(a, { x: undefined })).toEqual(['x-a y-a', null, 'a']);
        expect(styleq({ x: 1 }, { $$css: true, x: null })).toEqual([
          '',
          null,
          ''
        ]);
      }
    });

    test('inline styles without effect do not change cached results', () => {
      for (let n = 0; n < 5; n++) {
        expect(styleq([a, { y: 'y-i' }, {}, b])).toEqual([
          'x-a y-b z-b',
          null,
          'a; b'
        ]);
      }
    });

    test('invalid values are reported every time', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const invalid = { $$css: true, x: 'x', y: 1 };
      for (let n = 0; n < 200; n++) {
        expect(styleq(invalid, { z: 1 })).toEqual(['x', { z: 1 }, '']);
      }
      expect(error).toHaveBeenCalledTimes(200);
      error.mockRestore();
    });
  });

  // Counts how often the value of a style's property is read
  const createCountedStyle = () => {
    const counted = {
      reads: 0,
      style: {
        $$css: true,
        get counted() {
          counted.reads++;
          return 'counted';
        }
      }
    };
    return counted;
  };

  test('does not read cached styles again', () => {
    const a = createCountedStyle();
    const b = createCountedStyle();
    const c = { $$css: true, c: 'c' };
    styleq(a.style, b.style, c);
    styleq(a.style, b.style, c);
    a.reads = b.reads = 0;
    expect(styleq(a.style, b.style, c)[0]).toBe('counted c');
    expect(styleq([a.style, [b.style], c])[0]).toBe('counted c');
    expect([a.reads, b.reads]).toEqual([0, 0]);
  });

  test('does not read cached styles again next to inline styles', () => {
    const a = createCountedStyle();
    const b = createCountedStyle();
    styleq([a.style, b.style], { x: 0, y: 0 });
    styleq(a.style, { x: 0 }, b.style);
    a.reads = b.reads = 0;
    // The values of inline styles can be different every time
    for (let n = 1; n < 5; n++) {
      const inline = { x: n, y: `${n}` };
      expect(styleq([a.style, b.style], inline)).toEqual([
        'counted',
        inline,
        ''
      ]);
      expect(styleq(a.style, { x: n }, b.style)).toEqual([
        'counted',
        { x: n },
        ''
      ]);
    }
    expect([a.reads, b.reads]).toEqual([0, 0]);
  });

  test('caches results for each set of inline properties', () => {
    const style = { $$css: true, a: 'a', b: 'b', c: 'c' };
    for (let n = 0; n < 3; n++) {
      expect(styleq(style, { a: 1 })[0]).toBe('b c');
      expect(styleq(style, { b: 1 })[0]).toBe('a c');
      expect(styleq(style, { a: 1, b: 1 })[0]).toBe('c');
      expect(styleq(style, { b: 1, a: 1 })[0]).toBe('c');
      expect(styleq(style, { a: 1 }, { b: null })[0]).toBe('c');
      expect(styleq(style, { a: undefined })[0]).toBe('a b c');
      expect(styleq(style)[0]).toBe('a b c');
    }
  });

  test('caches several styles before the same style', () => {
    const last = { $$css: 'last', a: 'a-last', b: 'b-last' };
    const others = ['x', 'y', 'z'].map((name) => ({
      $$css: name,
      a: `a-${name}`,
      c: `c-${name}`
    }));
    for (let n = 0; n < 5; n++) {
      others.forEach((other) => {
        const result = styleq(other, last);
        expect(result).toEqual(styleqNoCache(other, last));
        expect(result[0]).toBe(`c-${other.$$css} a-last b-last`);
      });
    }
  });

  test('supports merges that start during another merge', () => {
    const nested = {
      $$css: true,
      y: 'y-nested',
      get x() {
        styleqNoCache({ $$css: true, x: 'n', q: 'q' }, { $$css: true, y: 'm' });
        return 'x-nested';
      }
    };
    const first = { $$css: true, q: 'q-first', x: 'x-first', y: 'y-first' };
    [styleq, styleqNoCache].forEach((fn) => {
      expect(fn([first, nested, { z: 1 }])[0]).toBe(
        'q-first y-nested x-nested'
      );
    });
  });

  test('recovers from an error during a merge', () => {
    let fail = true;
    const style = {
      $$css: true,
      a: 'a',
      get b() {
        if (fail) {
          throw new Error('fail');
        }
        return 'b';
      }
    };
    expect(() => styleq(style, { c: 1 })).toThrow('fail');
    fail = false;
    expect(styleq(style, { c: 1 })).toEqual(['a b', { c: 1 }, '']);
  });

  test('supports any number of inline property names', () => {
    const style = { $$css: true, a: 'a', b: 'b' };
    for (let n = 0; n < 25000; n++) {
      const inline = { [`--generated-${n}`]: n, b: n };
      const [className, inlineStyle] = styleq(style, inline);
      if (className !== 'a' || inlineStyle.b !== n) {
        throw new Error(`Unexpected result: ${className}`);
      }
    }
    expect(styleq(style, { a: 1 })).toEqual(['b', { a: 1 }, '']);
  });

  test('dedupes any number of generated property names', () => {
    for (let n = 0; n < 5000; n++) {
      const prop = `--generated-${n}`;
      expect(
        styleqNoCache({ $$css: true, [prop]: 'a', b: 'b' }, { [prop]: n })
      ).toEqual(['b', { [prop]: n }, '']);
    }
  });

  test('does not retain styles', async () => {
    v8.setFlagsFromString('--expose_gc');
    const gc = vm.runInNewContext('gc');
    const last = { $$css: true, a: 'a' };
    const refs = [];
    const mergeTemporaryStyles = () => {
      for (let n = 0; n < 20; n++) {
        const temporary = { $$css: true, b: `b${n}` };
        styleq(temporary, last);
        styleq(temporary, last);
        styleq(last, temporary);
        styleq(temporary, last, { c: 1 });
        refs.push(new WeakRef(temporary));
      }
    };
    mergeTemporaryStyles();
    // WeakRef targets are kept until the current job ends
    await new Promise((resolve) => setTimeout(resolve, 0));
    gc();
    expect(refs.filter((ref) => ref.deref() !== undefined).length).toBe(0);
    // Keep the last style, which the results are cached on, until now
    expect(styleq(last)[0]).toBe('a');
  });

  test('disableMix dedupes inline styles', () => {
    const [, inlineStyle] = styleqNoMix([{ a: 'a' }, { a: 'aa' }]);
    expect(inlineStyle).toEqual({ a: 'aa' });
    const [, inlineStyle2] = styleqNoMix([{ a: 'a' }, { a: null }]);
    expect(inlineStyle2).toEqual({ a: null });
  });

  test('disableMix ignores "undefined" in later inline styles', () => {
    const styleqNoMixNoCache = styleq.factory({
      disableCache: true,
      disableMix: true
    });
    const a = { $$css: true, width: 'width-a' };
    const b = { $$css: true, color: 'color-b' };
    [styleqNoMix, styleqNoMixNoCache].forEach((merge) => {
      expect(merge({ x: 1 }, { x: undefined })[1]).toEqual({ x: 1 });
      expect(merge({ x: 1 }, { x: undefined }, { x: 2 })[1]).toEqual({ x: 2 });
      expect(merge({ x: null }, { x: undefined })[1]).toEqual({ x: null });
      // The second merge uses the cached class names
      for (let i = 0; i < 2; i++) {
        expect(merge([a, { x: i }], [b, { x: undefined, y: 2 }])).toEqual([
          'width-a color-b',
          { x: i, y: 2 },
          ''
        ]);
      }
    });
  });

  test('disableMix preserves order of stringified inline style', () => {
    const [, inlineStyle] = styleqNoMix([{ font: 'inherit', fontSize: 12 }]);
    const str = stringifyInlineStyle(inlineStyle);
    expect(str).toMatchInlineSnapshot(`"font:inherit;fontSize:12;"`);

    const [, inlineStyle2] = styleqNoMix([
      { font: 'inherit' },
      { fontSize: 12 }
    ]);
    const str2 = stringifyInlineStyle(inlineStyle2);
    expect(str2).toMatchInlineSnapshot(`"font:inherit;fontSize:12;"`);

    const [, inlineStyle3] = styleqNoMix([
      { font: 'inherit', fontSize: 12 },
      { fontSize: undefined, font: 'serif' }
    ]);
    const str3 = stringifyInlineStyle(inlineStyle3);
    expect(str3).toMatchInlineSnapshot(`"font:serif;fontSize:12;"`);
  });

  test('disableMix caches compiled styles whatever the inline styles', () => {
    const a = createCountedStyle();
    const b = { $$css: true, b: 'b' };
    styleqNoMix(a.style, b);
    a.reads = 0;
    for (let n = 0; n < 5; n++) {
      const inline = { counted: n, [`p${n}`]: n };
      expect(styleqNoMix(a.style, b, inline)).toEqual([
        'counted b',
        inline,
        ''
      ]);
      expect(styleqNoMix({ z: 1, x: 0 }, [a.style, { x: n }], b)).toEqual([
        'counted b',
        { z: 1, x: n },
        ''
      ]);
      expect(styleqNoMix(inline)).toEqual(['', inline, '']);
    }
    expect(a.reads).toBe(0);
  });

  test('disableMix does not dedupe class names and inline styles', () => {
    const a = { $$css: true, a: 'a', ':focus$a': 'focus$a' };
    const b = { $$css: true, b: 'b' };
    const binline = { b: 'b', bb: null };

    // Both should produce: [ 'a hover$a b', { b: 'b' } ]
    expect(styleqNoMix([a, b, binline])).toEqual(styleqNoMix([a, binline, b]));
  });

  test('supports generating debug strings', () => {
    const a = { $$css: 'path/to/a:1', a: 'aaa' };
    const b = { $$css: 'path/to/b:2', b: 'bbb' };
    const c = { $$css: 'path/to/c:3', b: 'ccc' };
    const [, , debugString] = styleq([a]);
    expect(debugString).toBe('path/to/a:1');
    const [, , dataStyleSrc] = styleq([a, [b, c]]);
    expect(dataStyleSrc).toBe('path/to/a:1; path/to/b:2; path/to/c:3');
    const [, , dataStyleSrcNoCache] = styleqNoCache([a, [b, c]]);
    expect(dataStyleSrcNoCache).toBe('path/to/a:1; path/to/b:2; path/to/c:3');
  });
});
