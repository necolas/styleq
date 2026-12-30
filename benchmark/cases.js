/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * Fixtures
 */

const basicStyleFixture1 = {
  $$css: true,
  backgroundColor: 'backgroundColor-1',
  color: 'color-1'
};

const basicStyleFixture2 = {
  $$css: true,
  backgroundColor: 'backgroundColor-2',
  color: 'color-2'
};

const bigStyleFixture = {
  $$css: true,
  backgroundColor: 'backgroundColor-3',
  borderColor: 'borderColor-3',
  borderStyle: 'borderStyle-3',
  borderWidth: 'borderWidth-3',
  boxSizing: 'boxSizing-3',
  display: 'display-3',
  listStyle: 'listStyle-3',
  marginBottom: 'marginBottom-3',
  marginInlineEnd: 'marginInlineEnd-3',
  marginInlineStart: 'marginInlineStart-3',
  marginLeft: 'marginLeft-3',
  marginRight: 'marginRight-3',
  marginTop: 'marginTop-3',
  paddingBottom: 'paddingBottom-3',
  paddingInlineEnd: 'paddingInlineEnd-3',
  paddingInlineStart: 'paddingInlineStart-3',
  paddingLeft: 'paddingLeft-3',
  paddingRight: 'paddingRight-3',
  paddingTop: 'paddingTop-3',
  textAlign: 'textAlign-3',
  textDecoration: 'textDecoration-3',
  whiteSpace: 'whiteSpace-3',
  wordWrap: 'wordWrap-3',
  zIndex: 'zIndex-3'
};

const bigStyleWithPseudosFixture = {
  $$css: true,
  backgroundColor: 'backgroundColor-4',
  border: 'border-4',
  color: 'color-4',
  cursor: 'cursor-4',
  display: 'display-4',
  fontFamily: 'fontFamily-4',
  fontSize: 'fontSize-4',
  lineHeight: 'lineHeight-4',
  marginEnd: 'marginEnd-4',
  marginStart: 'marginStart-4',
  paddingEnd: 'paddingEnd-4',
  paddingStart: 'paddingStart-4',
  textAlign: 'textAlign-4',
  textDecoration: 'textDecoration-4',
  ':focus$color': 'focus$color-4',
  ':focus$textDecoration': 'focus$textDecoration-4',
  ':active$transform': 'active$transform-4',
  ':active$transition': 'active$transition-4'
};

const complexNestedStyleFixture = [
  bigStyleFixture,
  false,
  false,
  false,
  false,
  [
    {
      $$css: true,
      cursor: 'cursor-a',
      touchAction: 'touchAction-a'
    },
    false,
    {
      $$css: true,
      outline: 'outline-b'
    },
    [
      {
        $$css: true,
        cursor: 'cursor-c',
        touchAction: 'touchAction-c'
      },
      false,
      false,
      {
        $$css: true,
        textDecoration: 'textDecoration-d',
        ':focus$textDecoration': 'focus$textDecoration-d'
      },
      false,
      [
        bigStyleWithPseudosFixture,
        {
          $$css: true,
          display: 'display-e',
          width: 'width-e'
        },
        [
          {
            $$css: true,
            ':active$transform': 'active$transform-f'
          }
        ]
      ]
    ]
  ]
];

const mixedStyleFixture = {
  $$css: true,
  backgroundColor: 'backgroundColor-m',
  color: 'color-m',
  display: 'display-m',
  fontSize: 'fontSize-m',
  lineHeight: 'lineHeight-m',
  marginTop: 'marginTop-m',
  paddingTop: 'paddingTop-m',
  zIndex: 'zIndex-m'
};

// Defines the same properties as mixedStyleFixture
const inlineStyleFixture = {
  backgroundColor: 'red',
  color: 'white',
  display: 'flex',
  fontSize: '16px',
  lineHeight: '1.5',
  marginTop: '0',
  paddingTop: '0',
  zIndex: '1'
};

const transformCache = new WeakMap();
const transform = (style) => {
  // Check the cache in case we've already seen this object
  if (transformCache.has(style)) {
    const flexStyle = transformCache.get(style);
    return flexStyle;
  }
  // Create a new compiled style for styleq
  const flexStyle = { ...style, display: 'display-flex' };
  transformCache.set(style, flexStyle);
  return flexStyle;
};

/**
 * Benchmark cases for a build of styleq, grouped by the kind of styles merged
 */

export function createCases(styleq) {
  const styleqNoCache = styleq.factory({ disableCache: true });
  const styleqNoMix = styleq.factory({ disableMix: true });
  const styleqTransform = styleq.factory({ transform });

  return {
    'Compiled styles': {
      'small object': () => {
        return styleq(basicStyleFixture1);
      },
      'large object': () => {
        return styleq(bigStyleFixture);
      },
      'small merge': () => {
        return styleq(basicStyleFixture1, basicStyleFixture2);
      },
      'large merge': () => {
        return styleq([complexNestedStyleFixture]);
      },
      'large merge (transform)': () => {
        return styleqTransform([complexNestedStyleFixture]);
      },
      'small merge (empty string)': () => {
        return styleq(basicStyleFixture1, basicStyleFixture2, '');
      }
    },
    'Compiled and inline styles': {
      'small mix': () => {
        return styleq(basicStyleFixture1, { width: '10px' });
      },
      'medium mix': () => {
        return styleq(mixedStyleFixture, { width: '10px' });
      },
      'medium mix (inline style first)': () => {
        return styleq({ width: '10px' }, mixedStyleFixture);
      },
      'medium mix (some properties overridden)': () => {
        return styleq(mixedStyleFixture, { color: 'white', zIndex: '1' });
      },
      'medium mix (all properties overridden)': () => {
        return styleq(mixedStyleFixture, inlineStyleFixture);
      },
      'large mix': () => {
        return styleq([complexNestedStyleFixture, { width: '10px' }]);
      },
      'medium mix (mix disabled)': () => {
        return styleqNoMix(mixedStyleFixture, { width: '10px' });
      },
      'large mix (mix disabled)': () => {
        return styleqNoMix([complexNestedStyleFixture, { width: '10px' }]);
      },
      'merged dynamic styles (mix disabled)': () => {
        return styleqNoMix(
          [basicStyleFixture1, { '--width': '10px' }],
          [basicStyleFixture2, { '--width': '20px' }]
        );
      },
      'merged dynamic styles (mix disabled, undefined value)': () => {
        return styleqNoMix(
          [basicStyleFixture1, { '--width': '10px' }],
          [basicStyleFixture2, { '--width': undefined }]
        );
      }
    },
    'Inline styles': {
      'small inline style': () => {
        return styleq({ backgroundColor: 'red' });
      },
      'large inline style': () => {
        return styleq({
          backgroundColor: 'red',
          borderColor: 'red',
          borderStyle: 'solid',
          borderWidth: '1px',
          boxSizing: 'border-bx',
          display: 'flex',
          listStyle: 'none',
          marginTop: '0',
          marginEnd: '0',
          marginBottom: '0',
          marginStart: '0',
          paddingTop: '0',
          paddingEnd: '0',
          paddingBottom: '0',
          paddingStart: '0',
          textAlign: 'start',
          textDecoration: 'none',
          whiteSpace: 'pre',
          zIndex: '0'
        });
      },
      'merged inline style': () => {
        return styleq(
          {
            backgroundColor: 'blue',
            borderColor: 'blue',
            display: 'block'
          },
          {
            backgroundColor: 'red',
            borderColor: 'red',
            borderStyle: 'solid',
            borderWidth: '1px',
            boxSizing: 'border-bx',
            display: 'flex',
            listStyle: 'none',
            marginTop: '0',
            marginEnd: '0',
            marginBottom: '0',
            marginStart: '0',
            paddingTop: '0',
            paddingEnd: '0',
            paddingBottom: '0',
            paddingStart: '0',
            textAlign: 'start',
            textDecoration: 'none',
            whiteSpace: 'pre',
            zIndex: '0'
          }
        );
      },
      'merged inline style (mix disabled)': () => {
        return styleqNoMix(
          {
            backgroundColor: 'blue',
            borderColor: 'blue',
            display: 'block'
          },
          {
            backgroundColor: 'red',
            borderColor: 'red',
            borderStyle: 'solid',
            borderWidth: '1px',
            boxSizing: 'border-bx',
            display: 'flex',
            listStyle: 'none',
            marginTop: '0',
            marginEnd: '0',
            marginBottom: '0',
            marginStart: '0',
            paddingTop: '0',
            paddingEnd: '0',
            paddingBottom: '0',
            paddingStart: '0',
            textAlign: 'start',
            textDecoration: 'none',
            whiteSpace: 'pre',
            zIndex: '0'
          }
        );
      }
    },
    'Cache misses': {
      'small object (cache miss)': () => {
        return styleq({ ...basicStyleFixture1 });
      },
      'large object (cache miss)': () => {
        return styleq({ ...bigStyleFixture });
      },
      'small merge (cache miss)': () => {
        return styleq({ ...basicStyleFixture1 }, { ...basicStyleFixture2 });
      }
    },
    'Cache disabled': {
      'small object (cache disabled)': () => {
        return styleqNoCache({ ...basicStyleFixture1 });
      },
      'large object (cache disabled)': () => {
        return styleqNoCache({ ...bigStyleFixture });
      },
      'small merge (cache disabled)': () => {
        return styleqNoCache(basicStyleFixture1, basicStyleFixture2);
      },
      'large merge (cache disabled)': () => {
        return styleqNoCache([complexNestedStyleFixture]);
      }
    }
  };
}
