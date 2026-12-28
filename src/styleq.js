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
// Styles are only ever held weakly, as keys of `next`.
type CacheNode = {
  +className: string,
  +debugString: string,
  // The properties that the first style of the sequence added to `parent`
  +props: $ReadOnlyArray<string>,
  +parent: CacheNode | null,
  // Results for each style that has preceded this sequence
  next: WeakMap<EitherStyle, CacheNode> | null
};

const root: CacheNode = {
  className: '',
  debugString: '',
  props: [],
  parent: null,
  next: new WeakMap()
};

// Returns true the first time that a merge defines the property. Properties are
// defined by the cached sequence, or else recorded in `definedProperties`.
function define(
  prop: string,
  cached: CacheNode | null,
  definedProperties: Array<string>
): boolean {
  for (let node = cached; node !== null; node = node.parent) {
    if (node.props.includes(prop)) {
      return false;
    }
  }
  if (definedProperties.includes(prop)) {
    return false;
  }
  definedProperties.push(prop);
  return true;
}

function createStyleq(options?: StyleqOptions): Styleq {
  const { disableCache, disableMix, transform } = options || {};

  return function styleq(...styles: Array<Styles>): StyleqResult {
    // The className and inline style to build up
    let className = '';
    let inlineStyle: null | InlineStyle = null;
    // The debug string to build up
    let debugString = '';
    // The cached sequence of styles that this merge starts with
    let cached: CacheNode | null = null;
    // The current position in the cache, or null once results can't be reused
    let node = disableCache === true ? null : root;
    // The properties defined by styles that aren't in the cached sequence
    const definedProperties: Array<string> = [];

    // Iterate over styles from last to first
    while (styles.length > 0) {
      const possibleStyle = styles.pop();
      // Skip empty items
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

      // Process an individual style object
      const style: $FlowFixMe =
        transform != null ? transform(possibleStyle) : possibleStyle;
      const compiledKeyValue = style.$$css;

      // ----- STATIC: Process compiled style object -----
      if (compiledKeyValue != null) {
        // Check the cache to see if we've already done this work
        const nextNode =
          node !== null && node.next !== null ? node.next.get(style) : null;
        if (nextNode != null) {
          cached = node = nextNode;
          className = nextNode.className;
          debugString = nextNode.debugString;
          continue;
        }

        // The class names defined by this object
        let classNameChunk = '';
        // The properties defined by this object
        const props: Array<string> | null = node !== null ? [] : null;

        for (const prop in style) {
          if (prop === '$$css') {
            continue;
          }
          const value = style[prop];
          // Each property value is used as an HTML class name
          // { 'debug.string': 'debug.string', opacity: 's-jskmnoqp' }
          if (typeof value === 'string' || value === null) {
            // Only add to chunks if this property hasn't already been seen
            if (define(prop, cached, definedProperties)) {
              if (props !== null) {
                props.push(prop);
              }
              if (value !== null) {
                classNameChunk += classNameChunk ? ' ' + value : value;
              }
            }
          }
          // If we encounter a value that isn't a string or `null`
          else {
            console.error(
              `styleq: ${prop} typeof ${String(
                value
              )} is not "string" or "null".`
            );
          }
        }

        // Order of classes in chunks matches property-iteration order of style
        // object. Order of chunks matches passed order of styles from first to
        // last (which we iterate over in reverse).
        if (classNameChunk) {
          className = className
            ? classNameChunk + ' ' + className
            : classNameChunk;
        }
        if (compiledKeyValue !== true) {
          debugString = debugString
            ? compiledKeyValue + '; ' + debugString
            : compiledKeyValue;
        }

        // Cache: write
        if (node !== null && props !== null) {
          cached = {
            className,
            debugString,
            // Copied to release the extra capacity of a growing array
            props: props.slice(),
            parent: cached,
            next: null
          };
          if (node.next === null) {
            node.next = new WeakMap();
          }
          node.next.set(style, cached);
          node = cached;
        }
      }

      // ----- DYNAMIC: Process inline style object -----
      else if (disableMix === true) {
        inlineStyle = Object.assign({} as $FlowFixMe, style, inlineStyle);
      } else {
        let subStyle: null | { ...InlineStyle } = null;
        for (const prop in style) {
          const value = style[prop];
          if (value !== undefined && define(prop, cached, definedProperties)) {
            // Cache is unnecessary overhead if results can't be reused.
            node = null;
            if (value !== null) {
              if (subStyle === null) {
                subStyle = {};
              }
              (subStyle as { ...InlineStyle })[prop] = value;
            }
          }
        }
        if (subStyle !== null) {
          inlineStyle = Object.assign(subStyle, inlineStyle);
        }
      }
    }

    return [className, inlineStyle, debugString];
  };
}

const styleq: IStyleq = createStyleq() as $FlowFixMe;
styleq.factory = createStyleq;

export { styleq };
