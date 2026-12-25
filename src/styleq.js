/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict
 */

'use strict';

import type {
  EitherStyle,
  IStyleq,
  InlineStyle,
  Styleq,
  StyleqOptions,
  StyleqResult,
  Styles
} from '../styleq.js.flow';

// The result of merging a sequence of compiled styles, from last to first.
// `first` is the result for the first style seen before them, `firstStyle`.
// Both are kept in memory as long as the node.
// `next` holds the results for the other ones.
type CacheNode = {
  +className: string,
  +debugString: string,
  firstStyle: EitherStyle | null,
  first: CacheNode | null,
  next: WeakMap<EitherStyle, CacheNode> | null
};

// [id, className, id, className, ...]
type Shape = Array<$FlowFixMe>;

const root: CacheNode = {
  className: '',
  debugString: '',
  // Never set here, so that styles used only once can be garbage collected
  firstStyle: null,
  first: null,
  next: new WeakMap()
};

const shapes: WeakMap<EitherStyle, Shape> = new WeakMap();

// Every property name gets a small integer id. A merge marks the ids it has
// seen with its own number, so checking a property is one array read.
const ids: Map<string, number> = new Map();
let generation = 0;
// Counts down the styles read without a shape until the next one is saved. The
// period is a prime number. Otherwise calls that read a fixed number of styles
// could save the same position each time and never reach the others.
let readsUntilSave = 61;

// Merges take this array and put it back when done. If a merge starts inside
// another one, for example from a getter, it finds null and uses a new array.
// It starts large because growing it as ids are added makes merges slower.
let freeMarks: Array<number> | null = new Array<number>(512).fill(0);

function idFor(prop: string): number {
  let id = ids.get(prop);
  if (id === undefined) {
    id = ids.size;
    ids.set(prop, id);
  }
  return id;
}

// Returns whether this is the first time the merge sees the property.
function mark(marks: Array<number>, id: number, current: number): boolean {
  if (marks[id] === current) {
    return false;
  }
  marks[id] = current;
  return true;
}

// Marks the properties of a compiled style, and returns the class names of those
// that the merge had not seen. Reading a style's properties is slow, so they are
// remembered for a style that was found in the cache, and for some of the others
// if `isDynamic`.
function readStyle(
  style: $FlowFixMe,
  marks: Array<number>,
  current: number,
  isDynamic: boolean,
  isHit: boolean
): string {
  let chunk = '';
  let shape = isDynamic || isHit ? shapes.get(style) : undefined;
  if (shape) {
    for (let i = 0; i < shape.length; i += 2) {
      const value = shape[i + 1];
      if (mark(marks, shape[i], current) && value !== null) {
        chunk += chunk ? ' ' + value : value;
      }
    }
    return chunk;
  }
  // Saving a shape is slow and wasted on an object that is never used again.
  // Saving only a few still reaches the styles that are reused.
  if (isHit || (isDynamic && --readsUntilSave === 0)) {
    readsUntilSave = 61;
    shape = [] as Shape;
  }
  for (const prop in style) {
    const value = style[prop];
    if (prop === '$$css') {
      continue;
    }
    if (typeof value === 'string' || value === null) {
      const id = idFor(prop);
      if (shape) {
        shape.push(id, value);
      }
      if (mark(marks, id, current) && value !== null) {
        chunk += chunk ? ' ' + value : value;
      }
    } else if (!isHit) {
      console.error(
        `styleq: ${prop} typeof ${String(value)} is not "string" or "null".`
      );
    }
  }
  // Only now, since a getter can throw or start another merge
  if (shape) {
    shapes.set(style, shape);
  }
  return chunk;
}

function createStyleq(options?: StyleqOptions): Styleq {
  const { disableCache, disableMix, transform } = options || {};

  return function styleq(...styles: Array<Styles>): StyleqResult {
    let className = '';
    let inlineStyle: InlineStyle | null = null;
    let debugString = '';
    // The current position in the cache
    let node: CacheNode | null = disableCache === true ? null : root;
    // Styles found in the cache, whose properties aren't marked yet
    let hits: Array<EitherStyle> | null = null;
    let marks: Array<number> | null = null;
    let current = 0;
    let isDynamic = false;

    // Iterate over styles from last to first
    while (styles.length > 0) {
      const possibleStyle = styles.pop();
      if (possibleStyle == null || possibleStyle === false) {
        continue;
      }
      // Push nested styles back onto the stack to be processed
      if (Array.isArray(possibleStyle)) {
        for (let i = 0; i < possibleStyle.length; i++) {
          styles.push(possibleStyle[i]);
        }
        continue;
      }

      const style: $FlowFixMe =
        transform != null ? transform(possibleStyle) : possibleStyle;

      const compiledKeyValue = style.$$css;
      if (compiledKeyValue != null) {
        const cached =
          node &&
          (node.firstStyle === style
            ? node.first
            : node.next && node.next.get(style));
        if (cached) {
          node = cached;
          if (hits) {
            hits.push(style);
          } else {
            hits = [style];
          }
          className = cached.className;
          debugString = cached.debugString;
          continue;
        }
      } else if (disableMix === true) {
        inlineStyle = Object.assign({} as $FlowFixMe, style, inlineStyle);
        continue;
      }

      if (marks === null) {
        marks = freeMarks || [];
        freeMarks = null;
        current = ++generation;
      }
      const seen = marks;
      // Mark the properties of cached styles only once they are needed
      if (hits) {
        for (let i = 0; i < hits.length; i++) {
          readStyle(hits[i], seen, current, false, true);
        }
        hits = null;
      }

      // ----- DYNAMIC: Process inline style object -----
      if (compiledKeyValue == null) {
        let subStyle: $FlowFixMe = null;
        for (const prop in style) {
          const value = style[prop];
          if (value !== undefined && mark(seen, idFor(prop), current)) {
            // Results can't be reused after this
            node = null;
            isDynamic = disableCache !== true;
            if (value !== null) {
              subStyle = subStyle || {};
              subStyle[prop] = value;
            }
          }
        }
        if (subStyle) {
          inlineStyle = Object.assign(subStyle, inlineStyle);
        }
        continue;
      }

      // ----- STATIC: Process compiled style object -----
      const chunk = readStyle(style, seen, current, isDynamic, false);
      if (chunk) {
        className = className ? chunk + ' ' + className : chunk;
      }
      if (compiledKeyValue !== true) {
        debugString = debugString
          ? compiledKeyValue + '; ' + debugString
          : compiledKeyValue;
      }

      if (node) {
        const parent = node;
        node = {
          className,
          debugString,
          firstStyle: null,
          first: null,
          next: null
        };
        if (parent !== root && parent.first === null) {
          parent.firstStyle = style;
          parent.first = node;
        } else {
          parent.next = parent.next || new WeakMap();
          parent.next.set(style, node);
        }
        // If the last style is new, cache only that style. This keeps one-off
        // calls cheap.
        if (parent === root) {
          node = null;
        }
      }
    }

    if (marks !== null) {
      freeMarks = marks;
    }
    return [className, inlineStyle, debugString];
  };
}

const styleq: IStyleq = createStyleq() as $FlowFixMe;
styleq.factory = createStyleq;

export { styleq };
