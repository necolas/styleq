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
  Styleq,
  StyleqOptions,
  InlineStyle,
  Styles
} from '../styleq.js.flow';

// The result of merging a compiled style with the sequence of styles after it.
// Styles are only ever held weakly, as keys of `next`.
type CacheNode = {
  +className: string,
  +debugString: string,
  // The properties that the style added to the sequence
  +props: $ReadOnlyArray<string>,
  // Results for each style that has preceded this sequence
  next: WeakMap<EitherStyle, CacheNode> | null
};

const root: CacheNode = {
  className: '',
  debugString: '',
  props: [],
  next: new WeakMap()
};

const compiledKey: '$$css' = '$$css';

function createStyleq(options?: StyleqOptions): Styleq {
  let disableCache;
  let disableMix;
  let transform;

  if (options != null) {
    disableCache = options.disableCache === true;
    disableMix = options.disableMix === true;
    transform = options.transform;
  }

  return function styleq() {
    // Keep track of property commits to the className
    const definedProperties: Array<string> = [];
    // The className and inline style to build up
    let className = '';
    let inlineStyle: null | InlineStyle = null;
    // The debug string to build up
    let debugString = '';
    // The current position in the cache, or null once results can't be reused
    let node = disableCache ? null : root;

    // This way of creating an array from arguments is fastest
    const styles: Array<Styles> = new Array(arguments.length);
    for (let i = 0; i < arguments.length; i++) {
      styles[i] = arguments[i];
    }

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
      const style =
        transform != null ? transform(possibleStyle) : possibleStyle;

      if (style.$$css != null) {
        // Build up the class names defined by this object
        let classNameChunk = '';

        // Check the cache to see if we've already done this work
        const nextNode =
          node !== null && node.next !== null ? node.next.get(style) : null;
        if (nextNode != null) {
          // Cache: read
          classNameChunk = nextNode.className;
          debugString = nextNode.debugString;
          // $FlowIgnore
          definedProperties.push.apply(definedProperties, nextNode.props);
          node = nextNode;
        }
        // Update the chunks with data from this object
        else {
          // The properties defined by this object
          const definedPropertiesChunk = [];
          for (const prop in style) {
            const value = style[prop];
            if (prop === compiledKey) {
              // Updating the debug string only happens once for each style in
              // the stack.
              const compiledKeyValue = style[prop];
              if (compiledKeyValue !== true) {
                debugString = debugString
                  ? compiledKeyValue + '; ' + debugString
                  : compiledKeyValue;
              }
              continue;
            }
            // Each property value is used as an HTML class name
            // { 'debug.string': 'debug.string', opacity: 's-jskmnoqp' }
            if (typeof value === 'string' || value === null) {
              // Only add to chunks if this property hasn't already been seen
              if (!definedProperties.includes(prop)) {
                definedProperties.push(prop);
                if (node !== null) {
                  definedPropertiesChunk.push(prop);
                }
                if (typeof value === 'string') {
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
          // Cache: write
          if (node !== null) {
            const newNode: CacheNode = {
              className: classNameChunk,
              debugString,
              // Copied to release the extra capacity of a growing array
              props: definedPropertiesChunk.slice(),
              next: null
            };
            // Created once there is a style before the sequence
            if (node.next === null) {
              node.next = new WeakMap();
            }
            node.next.set(style, newNode);
            node = newNode;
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
      }

      // ----- DYNAMIC: Process inline style object -----
      else {
        if (disableMix) {
          if (inlineStyle == null) {
            inlineStyle = {};
          }
          inlineStyle = Object.assign(
            {} as { ...InlineStyle },
            style,
            inlineStyle
          );
        } else {
          let subStyle: null | { ...InlineStyle } = null;
          for (const prop in style) {
            const value = style[prop];
            if (value !== undefined) {
              if (!definedProperties.includes(prop)) {
                if (value != null) {
                  if (inlineStyle == null) {
                    inlineStyle = {};
                  }
                  if (subStyle == null) {
                    subStyle = {};
                  }
                  (subStyle as { ...InlineStyle })[prop] = value;
                }
                definedProperties.push(prop);
                // Cache is unnecessary overhead if results can't be reused.
                node = null;
              }
            }
          }
          if (subStyle != null) {
            inlineStyle = Object.assign(subStyle, inlineStyle);
          }
        }
      }
    }

    const styleProps = [className, inlineStyle, debugString];
    return styleProps;
  };
}

const styleq: IStyleq = createStyleq() as $FlowFixMe;
styleq.factory = createStyleq;

export { styleq };
