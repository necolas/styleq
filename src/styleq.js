/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict
 */

import type {
  EitherStyle,
  IStyleq,
  InlineStyle,
  Styleq,
  StyleqOptions,
  StyleqResult,
  Styles
} from '../styleq.js.flow';

// The result of merging a sequence of styles, from last to first. The next
// compiled style, or the name of the next inline property, leads to the next
// result. The values of inline styles have no effect on class names, so they
// aren't part of the sequence.
type CacheNode = {
  className: string,
  debugString: string,
  // The properties that this step added to those of `parent`
  props: Array<string>,
  parent: CacheNode | null,
  compiled: WeakMap<EitherStyle, CacheNode> | null,
  inline: Map<string, CacheNode> | null
};

function createNode(parent: CacheNode | null): CacheNode {
  return {
    className: parent !== null ? parent.className : '',
    debugString: parent !== null ? parent.debugString : '',
    props: [],
    parent,
    compiled: null,
    inline: null
  };
}

const hasOwn = (Object.prototype as $FlowFixMe).hasOwnProperty;

let root = createNode(null);
// Start again when this many inline properties are cached, so that generated
// names do not add up.
const maxInlineNodes = 10000;
let inlineNodes = 0;

// Whether the property is defined by any of the styles that led to the node
function isDefined(node: CacheNode, prop: string): boolean {
  let current: CacheNode | null = node;
  while (current !== null) {
    const props = current.props;
    for (let i = 0; i < props.length; i++) {
      if (props[i] === prop) {
        return true;
      }
    }
    current = current.parent;
  }
  return false;
}

// Merges an inline style with the later ones. A later `undefined` is ignored.
function mergeInline(
  style: InlineStyle,
  later: InlineStyle | null
): InlineStyle {
  const result = (Object as $FlowFixMe).assign({}, style);
  if (later !== null) {
    for (const prop in later) {
      const value = later[prop];
      if (value !== undefined) {
        result[prop] = value;
      }
    }
  }
  return result;
}

// The inline styles that were skipped by the last call to `find`
let skippedStyle: InlineStyle | null = null;

// Finds the result of compiled styles if the sequence is cached. Inline styles
// can be skipped if they don't affect the result.
function find(
  styles: ReadonlyArray<Styles>,
  from: CacheNode,
  skipInline: boolean
): CacheNode | void {
  let node: CacheNode | void = from;
  for (let i = styles.length - 1; node !== undefined && i >= 0; i--) {
    const style = styles[i];
    if (Array.isArray(style)) {
      node = find(style, node, skipInline);
    } else if (style != null && style !== false && style !== '') {
      const next: CacheNode | void =
        node.compiled !== null ? node.compiled.get(style) : undefined;
      if (next !== undefined) {
        node = next;
      } else if (skipInline && style.$$css == null) {
        skippedStyle = mergeInline(style, skippedStyle);
      } else {
        return undefined;
      }
    }
  }
  return node;
}

function createStyleq(options?: StyleqOptions<>): Styleq<> {
  const { disableCache, disableMix, transform } = options || {};
  const isCached = disableCache !== true;

  return function styleq(...styles: Array<Styles>): StyleqResult {
    if (isCached && transform == null) {
      skippedStyle = null;
      const found = find(styles, root, disableMix === true);
      if (found !== undefined) {
        return [found.className, skippedStyle, found.debugString];
      }
    }
    // The result of the styles processed so far
    // Not created by `createNode`, as engines can allocate all of the objects from
    // one place as long-lived when the cached ones are. That's slow for this one.
    let node: CacheNode = isCached
      ? root
      : {
          className: '',
          debugString: '',
          props: [],
          parent: null,
          compiled: null,
          inline: null
        };
    let inlineStyle: null | InlineStyle = null;

    // Iterate over styles from last to first
    while (styles.length > 0) {
      const possibleStyle = styles.pop();
      // Skip empty items
      if (
        possibleStyle == null ||
        possibleStyle === false ||
        possibleStyle === ''
      ) {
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
        const cached =
          node.compiled !== null ? node.compiled.get(style) : undefined;
        if (cached !== undefined) {
          node = cached;
          continue;
        }

        const nextNode = isCached ? createNode(node) : node;
        // The class names defined by this object
        let classNameChunk = '';
        // The properties defined by this object
        const props: Array<string> = isCached ? [] : node.props;
        let isValid = true;

        for (const prop in style) {
          if (prop === '$$css') {
            continue;
          }
          const value = style[prop];
          // Each property value is used as an HTML class name
          // { 'debug.string': 'debug.string', opacity: 's-jskmnoqp' }
          if (typeof value === 'string' || value === null) {
            // Only add to chunks if this property hasn't already been seen
            if (!isDefined(node, prop)) {
              props.push(prop);
              if (value !== null) {
                classNameChunk += classNameChunk ? ' ' + value : value;
              }
            }
          }
          // If we encounter a value that isn't a string or `null`
          else {
            isValid = false;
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
          nextNode.className = node.className
            ? classNameChunk + ' ' + node.className
            : classNameChunk;
        }
        if (compiledKeyValue !== true) {
          nextNode.debugString = node.debugString
            ? compiledKeyValue + '; ' + node.debugString
            : compiledKeyValue;
        }
        if (isCached) {
          // Copied to release the extra capacity of a growing array
          nextNode.props = props.slice();
          // Invalid values are reported every time when mixed with inline styles
          if (isValid || inlineStyle === null || disableMix === true) {
            node.compiled = node.compiled || new WeakMap();
            node.compiled.set(style, nextNode);
          }
        }
        node = nextNode;
      }

      // ----- DYNAMIC: Process inline style object -----
      else if (disableMix === true) {
        inlineStyle = mergeInline(style, inlineStyle);
      } else {
        // There is nothing to record if there are no more styles
        const isLast = styles.length === 0;
        let subStyle: null | { ...InlineStyle } = null;
        for (const prop in style) {
          const value = style[prop];
          if (value === undefined) {
            continue;
          }
          let nextNode =
            isLast || node.inline === null ? undefined : node.inline.get(prop);
          if (nextNode === undefined) {
            // An overridden property is found faster in the inline style
            if (
              (inlineStyle !== null && hasOwn.call(inlineStyle, prop)) ||
              isDefined(node, prop)
            ) {
              continue;
            }
            if (!isLast) {
              nextNode = isCached ? createNode(node) : node;
              nextNode.props.push(prop);
              if (isCached) {
                node.inline = node.inline || new Map();
                node.inline.set(prop, nextNode);
                if (++inlineNodes > maxInlineNodes) {
                  inlineNodes = 0;
                  root = createNode(null);
                }
              }
              node = nextNode;
            }
          } else {
            node = nextNode;
          }
          if (value !== null) {
            if (subStyle === null) {
              subStyle = {};
            }
            (subStyle as { ...InlineStyle })[prop] = value;
          }
        }
        if (subStyle !== null) {
          inlineStyle =
            inlineStyle === null
              ? subStyle
              : (Object as $FlowFixMe).assign(subStyle, inlineStyle);
        }
      }
    }

    return [node.className, inlineStyle, node.debugString];
  };
}

const styleq: IStyleq = createStyleq() as $FlowFixMe;
styleq.factory = createStyleq as $FlowFixMe;

export { styleq };
