/**
 * Copyright (c) Nicolas Gallagher
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Smaller changes aren't reported as slower or faster
const threshold = 0.05;

export function getMedian(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  return (sorted[Math.ceil(middle) - 1] + sorted[Math.floor(middle)]) / 2;
}

/**
 * Compares the times of two builds. The change is the median of the ratios
 * between every pair of times, and its 99% confidence interval comes from the
 * rank of the ratios (Hodges-Lehmann). A few slow rounds don't affect it, and
 * times don't have to follow a normal distribution.
 */
export function compareTimes(base, patch) {
  const ratios = base
    .flatMap((baseTime) => patch.map((patchTime) => patchTime / baseTime))
    .sort((a, b) => a - b);
  const count = ratios.length;
  const deviation = Math.sqrt((count * (base.length + patch.length + 1)) / 12);
  const rank = Math.max(0, Math.floor(count / 2 - 2.576 * deviation));
  const change = getMedian(ratios) - 1;
  const low = ratios[rank] - 1;
  const high = ratios[count - 1 - rank] - 1;

  let verdict = '';
  if (change >= threshold && low > 0) {
    verdict = 'slower';
  } else if (change <= -threshold && high < 0) {
    verdict = 'faster';
  }

  return {
    base: getMedian(base),
    patch: getMedian(patch),
    change,
    low,
    high,
    verdict
  };
}

function formatTime(time) {
  return time.toFixed(time < 100 ? 1 : 0);
}

function formatChange(change) {
  const percentage = (change * 100).toFixed(1);
  return `${change > 0 ? '+' : ''}${percentage}%`;
}

/**
 * Creates a markdown summary and table from the comparison of each case
 */
export function createReport(groups) {
  const verdicts = Object.values(groups)
    .flatMap((cases) => Object.values(cases))
    .map((result) => result.verdict);
  const slower = verdicts.filter((verdict) => verdict === 'slower').length;
  const faster = verdicts.filter((verdict) => verdict === 'faster').length;
  const summary =
    slower + faster === 0
      ? 'No change found'
      : `${slower} slower, ${faster} faster`;

  const rows = [
    `**${summary}** in ${verdicts.length} cases.`,
    '',
    '| **Nanoseconds per call** | **Base** | **Patch** | **Change** | **99% interval** |  |',
    '| :--- | ---: | ---: | ---: | ---: | :--- |'
  ];
  Object.entries(groups).forEach(([group, cases]) => {
    rows.push(`| **${group}** |  |  |  |  |  |`);
    Object.entries(cases).forEach(([name, result]) => {
      const { base, patch, change, low, high, verdict } = result;
      const cells = [
        `&middot; ${name}`,
        formatTime(base),
        formatTime(patch),
        formatChange(change),
        `${formatChange(low)} to ${formatChange(high)}`,
        verdict && `**${verdict}**`
      ];
      rows.push(`| ${cells.join(' | ')} |`);
    });
  });
  return rows.join('\n');
}
