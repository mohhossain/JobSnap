import { describe, expect, it } from 'vitest';
import { sampleWorkspace } from './fixtures';
import {
  blankDraft,
  draftFor,
  photoRecords,
  saveMockJob,
  summarize,
  transitionProject,
} from './model';
import {
  captureContext,
  capturePhoto,
  comparisonPhotos,
  editCapture,
  newCaptureSession,
  photoCounts,
  saveCapturedPhotos,
  saveComparison,
  updatePhotos,
} from './photo-data';

const now = new Date(2026, 11, 15, 14);
const at = now.getTime();
const original = sampleWorkspace(now);
const first = capturePhoto(newCaptureSession('test'), 'deck', 'before', 'deck', at);
const pair = capturePhoto(first, 'deck', 'after', 'cabinets', at + 1);
const comparison = { id: 'pair', projectId: 'deck', beforeId: 'test-0', afterId: 'test-1' };

describe('project photography', () => {
  it('only preselects an eligible project and preserves a valid requested category', () => {
    expect(captureContext(original, 'deck', 'after')).toEqual({
      projectId: 'deck',
      category: 'after',
    });
    expect(captureContext(original, ['deck'], 'unknown')).toEqual({
      projectId: undefined,
      category: 'before',
    });
    const archived = transitionProject(original, 'deck', 'archived', at);
    expect(captureContext(archived, 'deck', 'progress').projectId).toBeUndefined();
    expect(saveCapturedPhotos(archived, pair, at)).toBe(archived);
  });

  it('keeps each capture category, timestamp, asset, project, caption and unique ID', () => {
    expect(pair.records).toEqual([
      { id: 'test-0', projectId: 'deck', category: 'before', asset: 'deck', at, caption: '' },
      {
        id: 'test-1',
        projectId: 'deck',
        category: 'after',
        asset: 'cabinets',
        at: at + 1,
        caption: '',
      },
    ]);
    expect(capturePhoto(pair, 'gate', 'after', 'gate', at)).toBe(pair);
    const edited = editCapture(pair, ['test-1'], { caption: '  Finished surface  ' });
    expect(edited.records.map((record) => record.caption)).toEqual(['', 'Finished surface']);
    expect(editCapture(edited, ['test-1'], null).records).toEqual(first.records);
    expect(saveCapturedPhotos(original, newCaptureSession(pair.id), at)).toBe(original);
  });

  it('saves once, derives counts, and updates Home activity and project recency without upload jobs', () => {
    const saved = saveCapturedPhotos(original, pair, at + 2);
    expect(photoCounts(photoRecords(saved, 'deck'))).toEqual({
      all: 3,
      before: 1,
      progress: 1,
      after: 1,
    });
    expect(saved.projects.find((project) => project.id === 'deck')?.updatedAt).toBe(at + 2);
    expect(summarize(saved).activity[0]).toMatchObject({
      projectId: 'deck',
      kind: 'photos',
      photoIds: ['test-0', 'test-1'],
    });
    expect(saved.uploads).toBe(original.uploads);
    expect(saveCapturedPhotos(saved, pair, at + 3)).toBe(saved);
    expect(
      saveCapturedPhotos(original, { ...first, records: [...first.records, ...first.records] }, at)
        .photos,
    ).toHaveLength(original.photos.length + 1);
  });

  it('recategorizes a scoped selection and removes deleted photos from timelines and counts', () => {
    const saved = saveCapturedPhotos(original, pair, at + 2);
    const foreign = photoRecords(original, 'gate')[0];
    expect(foreign).toBeDefined();
    const recategorized = updatePhotos(saved, 'deck', ['test-0', 'test-1', foreign?.id ?? ''], {
      category: 'progress',
    });
    expect(photoCounts(photoRecords(recategorized, 'deck'))).toEqual({
      all: 3,
      before: 0,
      progress: 3,
      after: 0,
    });
    expect(photoRecords(recategorized, 'gate')).toEqual(photoRecords(original, 'gate'));
    const one = updatePhotos(recategorized, 'deck', ['test-0'], null);
    expect(one.activity[0]).toMatchObject({ photoIds: ['test-1'], text: 'Added 1 photo' });
    const none = updatePhotos(one, 'deck', ['test-1'], null);
    expect(none.activity.find(({ id }) => id === saved.activity[0]?.id)).toBeUndefined();
  });

  it('validates comparisons, supports replacement, and removes invalid references on changes', () => {
    const saved = saveCapturedPhotos(original, pair, at + 2);
    expect(saveComparison(saved, { ...comparison, projectId: 'gate' })).toBe(saved);
    expect(saveComparison(saved, { ...comparison, afterId: comparison.beforeId })).toBe(saved);
    const compared = saveComparison(saved, comparison);
    expect(comparisonPhotos(compared.photos, comparison)?.after.id).toBe('test-1');
    const replacement = capturePhoto(
      newCaptureSession('replacement'),
      'deck',
      'after',
      'deck',
      at + 3,
    );
    const withReplacement = saveCapturedPhotos(compared, replacement, at + 4);
    expect(
      saveComparison(withReplacement, { ...comparison, afterId: 'replacement-0' }).comparisons,
    ).toEqual([{ ...comparison, afterId: 'replacement-0' }]);
    expect(updatePhotos(compared, 'deck', ['test-0'], null).comparisons).toEqual([]);
    expect(
      updatePhotos(compared, 'deck', ['test-1'], { category: 'progress' }).comparisons,
    ).toEqual([]);
  });

  it.each(['completed', 'archived'] as const)(
    'preserves %s status and schedule when editing details',
    (status) => {
      const scheduled = saveMockJob(
        original,
        { ...blankDraft, title: 'Future job', scheduled: true, date: '2026-12-16', time: '08:00' },
        now,
      );
      const created = scheduled.projects.at(-1);
      if (!created) throw new Error('Missing fixture job');
      const complete = transitionProject(
        transitionProject(scheduled, created.id, 'active', at),
        created.id,
        'completed',
        at,
      );
      const prior =
        status === 'archived' ? transitionProject(complete, created.id, status, at) : complete;
      const project = prior.projects.find((item) => item.id === created.id);
      if (!project) throw new Error('Missing fixture job');
      const updated = saveMockJob(
        prior,
        { ...draftFor(project), title: 'Updated' },
        now,
        project.id,
        true,
      );
      expect(updated.projects.find((item) => item.id === project.id)).toMatchObject({
        status,
        title: 'Updated',
        scheduledAt: created.scheduledAt,
        createdAt: created.createdAt,
      });
    },
  );
});
