/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

'use strict';

import { styleq } from '../src/styleq';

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
      jest.spyOn(global.console, 'error').mockImplementation((msg) => {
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

  test('dedupes against cached styles that follow an empty inline style', () => {
    const a = { $$css: true, a: 'a' };
    const inline = { a: 'inline' };
    styleq([a]);
    expect(styleq([inline, a, {}])).toEqual(['a', null, '']);
  });

  test('supports calls made while merging', () => {
    const a = { $$css: true, x: 'ax', y: 'ay' };
    const b = {
      $$css: true,
      y: 'by',
      get x() {
        styleq({ $$css: true, x: 'n', q: 'q' }, { $$css: true, y: 'm' });
        return 'bx';
      }
    };
    expect(styleq([a, b])[0]).toBe('by bx');
  });

  test('disableMix dedupes inline styles', () => {
    const [, inlineStyle] = styleqNoMix([{ a: 'a' }, { a: 'aa' }]);
    expect(inlineStyle).toEqual({ a: 'aa' });
    const [, inlineStyle2] = styleqNoMix([{ a: 'a' }, { a: null }]);
    expect(inlineStyle2).toEqual({ a: null });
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
  });

  test('disableMix does not dedupe class names and inline styles', () => {
    const a = { $$css: true, a: 'a', ':focus$a': 'focus$a' };
    const b = { $$css: true, b: 'b' };
    const binline = { b: 'b', bb: null };

    // Both should produce: [ 'a hover$a b', { b: 'b' } ]
    expect(styleqNoMix([a, b, binline])).toEqual(styleqNoMix([a, binline, b]));
  });

  test('returns the same result however often a style is reused', () => {
    const reused = { $$css: true, a: 'a', b: 'b', c: null };
    for (let i = 0; i < 200; i++) {
      const created = { $$css: true, b: 'b2', c: 'c2' };
      expect(styleq(reused, created, { a: 1 })).toEqual([
        'b2 c2',
        { a: 1 },
        ''
      ]);
    }
  });

  test('ignores invalid values however often a style is reused', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const invalid = { $$css: true, a: 'a', b: 1 };
    for (let i = 0; i < 200; i++) {
      expect(styleq(invalid, { c: 1 })).toEqual(['a', { c: 1 }, '']);
    }
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  test('reads a style again after one of its getters throws', () => {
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
    for (let i = 0; i < 200; i++) {
      expect(() => styleq(style, { c: 1 })).toThrow('fail');
    }
    fail = false;
    expect(styleq(style, { c: 1 })).toEqual(['a b', { c: 1 }, '']);
  });

  test('caches several styles before the same style', () => {
    const last = { $$css: 'last', a: 'a-last', b: 'b-last' };
    const others = ['x', 'y', 'z'].map((name) => ({
      $$css: name,
      a: `a-${name}`,
      c: `c-${name}`
    }));
    for (let i = 0; i < 5; i++) {
      others.forEach((other) => {
        const result = styleq(other, last);
        expect(result).toEqual(styleqNoCache(other, last));
        expect(result[0]).toBe(`c-${other.$$css} a-last b-last`);
      });
    }
  });

  test('remembers styles that were found in the cache', () => {
    let reads = 0;
    const style = new Proxy(
      { $$css: true, a: 'a' },
      {
        ownKeys(target) {
          reads++;
          return Reflect.ownKeys(target);
        }
      }
    );
    styleq(style);
    styleq({ opacity: 1 }, style);
    reads = 0;
    expect(styleq({ a: 1, opacity: 1 }, style)).toEqual([
      'a',
      { opacity: 1 },
      ''
    ]);
    expect(reads).toBe(0);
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
