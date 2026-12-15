import { describe, expect, it } from 'vitest';
import { comparisonCanvas, dividerCoordinates } from './comparison-layout';
import { photoRecords } from './model';
import { sampleWorkspace } from './fixtures';
import { comparisonPhotos } from './photo-data';
import { addPhotoPolishFixture, photoPolishProject } from './photo-polish-fixture';

describe('comparison canvas', () => {
  it.each([1.5, 440 / 600])(
    'fits matching photos at ratio %s without padding or distortion',
    (ratio) => {
      const canvas = comparisonCanvas('slider', 366, 440, ratio, ratio, 2);
      expect(canvas.width / canvas.height).toBeCloseTo(ratio);
      expect(canvas.width).toBeLessThanOrEqual(366);
      expect(canvas.height).toBeLessThanOrEqual(440);
      expect(canvas.beforeWidth).toBe(canvas.afterWidth);
    },
  );

  it('fits mixed aspects side by side at a common rendered height', () => {
    const portrait = 440 / 600;
    const landscape = 1.5;
    const canvas = comparisonCanvas('side', 296, 440, portrait, landscape, 2);
    expect(canvas.beforeWidth / canvas.height).toBeCloseTo(portrait);
    expect(canvas.afterWidth / canvas.height).toBeCloseTo(landscape);
    expect(canvas.width).toBeCloseTo(296);
  });

  it('clips the reveal at the edges and bounds the divider and handle inside the same canvas', () => {
    const left = dividerCoordinates(296, -6, 34);
    const right = dividerCoordinates(296, 108, 34);
    expect(left).toEqual({ edge: 0, line: 0, handleCenter: 17 });
    expect(right).toEqual({ edge: 296, line: 294, handleCenter: 279 });
    expect(dividerCoordinates(296, 50, 34)).toEqual({ edge: 148, line: 147, handleCenter: 148 });
  });
});

it('adds 84 photos across seven dates only when loading the development fixture', () => {
  const now = new Date(2026, 11, 15, 16);
  const normal = sampleWorkspace(now);
  expect(photoRecords(normal, photoPolishProject)).toHaveLength(0);
  const withDemo = addPhotoPolishFixture(normal, now);
  const photos = photoRecords(withDemo, photoPolishProject);
  expect(photos).toHaveLength(84);
  expect(new Set(photos.map((photo) => new Date(photo.at).toDateString())).size).toBe(7);
  expect(addPhotoPolishFixture(withDemo, now)).toBe(withDemo);
  const [comparison] = withDemo.comparisons.filter(
    (entry) => entry.projectId === photoPolishProject,
  );
  expect(comparison && comparisonPhotos(photos, comparison)).toMatchObject({
    before: { asset: 'shed-before' },
    after: { asset: 'shed-after' },
  });
  expect(withDemo.photos.filter((record) => record.projectId !== photoPolishProject)).toEqual(
    normal.photos,
  );
});
