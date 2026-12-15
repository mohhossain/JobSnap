import { describe, expect, it } from 'vitest';
import { actionBlocked, progressPercent, projectStatuses } from './behavior';

describe('UI behavior', () => {
  it('blocks disabled or busy actions independently', () => {
    expect(actionBlocked(false, false)).toBe(false);
    expect(actionBlocked(true, false)).toBe(true);
    expect(actionBlocked(false, true)).toBe(true);
    expect(actionBlocked(true, true)).toBe(true);
  });

  it('clamps and rounds visible and accessible progress consistently', () => {
    expect([-1, 0.376, 1.3, Number.NaN, Infinity].map(progressPercent)).toEqual([0, 38, 100, 0, 0]);
  });

  it('gives project states distinct labels and reserves attention for ongoing work', () => {
    expect(Object.values(projectStatuses).map(({ label }) => label)).toEqual([
      'Scheduled',
      'In progress',
      'Completed',
      'Archived',
    ]);
    expect(projectStatuses.inProgress.tone).toBe('warning');
    expect(projectStatuses.completed.tone).toBe('success');
  });
});
