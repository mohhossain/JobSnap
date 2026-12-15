import { describe, expect, it } from 'vitest';
import { sampleWorkspace } from './fixtures';
import {
  addWorkNote,
  atLocalDay,
  blankDraft,
  captureForProject,
  createMockJob,
  deleteWorkNote,
  draftFor,
  emptyWorkspace,
  groupActivity,
  listProjects,
  photoRecords,
  reuseCustomerAddress,
  saveMockJob,
  summarize,
  transitionProject,
  validateDraft,
} from './model';

const now = new Date(2026, 11, 14, 14);
const original = sampleWorkspace(now);
const draft = { ...blankDraft, title: ' West fence ' };

describe('project workspace', () => {
  it('derives Home and category counts from shared records', () => {
    const result = summarize(original);
    expect(result).toMatchObject({ activeCount: 3, scheduledCount: 2, featured: { id: 'deck' } });
    expect(result.upcoming.map((job) => job.id)).toEqual(['painting', 'driveway']);
    expect(photoRecords(original, 'deck').map((photo) => photo.category)).toEqual(['progress']);
    expect(summarize(emptyWorkspace)).toMatchObject({ empty: true, attention: [] });
    expect(
      summarize({
        ...original,
        uploads: original.uploads.map((upload) => ({ ...upload, status: 'completed' })),
      }).attention,
    ).toEqual([]);
  });

  it('searches all indexed fields and applies the chosen filter and sort', () => {
    expect(listProjects(original, 'all', 'mORGan', 'name').map((p) => p.id)).toEqual([
      'deck',
      'painting',
    ]);
    expect(listProjects(original, 'active', 'birch', 'updated').map((p) => p.id)).toEqual(['gate']);
    expect(listProjects(original, 'scheduled', 'GATE', 'updated')).toEqual([]);
    expect(listProjects(original, 'scheduled', '', 'schedule').map((p) => p.id)).toEqual([
      'painting',
      'driveway',
    ]);
    const changed = createMockJob(original, draft, now);
    expect(listProjects(changed, 'active', '', 'created')[0]?.title).toBe('West fence');
  });

  it('creates a job from a name and validates local calendar dates and time', () => {
    const next = createMockJob(emptyWorkspace, draft, now);
    expect(next.projects[0]).toMatchObject({
      title: 'West fence',
      customerId: '',
      address: '',
      status: 'active',
    });
    expect(next.activity[0]?.projectId).toBe(next.projects[0]?.id);
    expect(validateDraft(blankDraft, now).errors.title).toBe('Enter a project name.');
    expect(
      validateDraft({ ...draft, scheduled: true, date: '2026-02-30', time: '27:25' }, now).errors,
    ).toEqual({
      date: 'Choose a valid date.',
      time: 'Choose a valid time.',
    });
    expect(
      validateDraft({ ...draft, scheduled: true, date: '2026-12-14', time: '10:05' }, now).errors
        .time,
    ).toBeDefined();
    const scheduled = createMockJob(
      original,
      { ...draft, scheduled: true, date: '2026-12-15', time: '07:45' },
      now,
    );
    expect(summarize(scheduled).upcoming[0]?.scheduledAt).toBe(atLocalDay(now, 1, 7, 45));
  });

  it('keeps manual address on selection, reuses an explicit address, and avoids duplicate customers', () => {
    const manual = { ...draft, customerId: 'morgan', address: 'Manual address' };
    expect(createMockJob(original, manual, now).projects.at(-1)?.address).toBe('Manual address');
    expect(
      reuseCustomerAddress(manual, { id: 'morgan', name: 'Morgan Ellis', address: '18 Cedar Lane' })
        .address,
    ).toBe('18 Cedar Lane');
    expect(
      createMockJob(original, { ...manual, newCustomer: ' morgan ELLIS ' }, now).customers,
    ).toHaveLength(original.customers.length);
    expect(
      createMockJob(original, { ...draft, newCustomer: 'Jamie Loft' }, now).customers.at(-1)?.name,
    ).toBe('Jamie Loft');
  });

  it('updates an existing project and retains its photos and history', () => {
    const deck = original.projects.find((p) => p.id === 'deck');
    if (!deck) throw new Error('Missing deck fixture');
    const changed = saveMockJob(
      original,
      { ...draftFor(deck), title: 'New deck title' },
      now,
      'deck',
      true,
    );
    expect(changed.projects).toHaveLength(original.projects.length);
    expect(listProjects(changed, 'active', 'New deck', 'updated')[0]?.id).toBe('deck');
    expect(changed.photos).toBe(original.photos);
    expect(changed.activity).toHaveLength(original.activity.length + 1);
    expect(saveMockJob(original, draft, now, 'missing', true)).toBe(original);
  });

  it('starts, completes, archives and restores while retaining schedule history', () => {
    const at = now.getTime();
    const active = transitionProject(original, 'painting', 'active', at);
    expect(summarize(active)).toMatchObject({ activeCount: 4, scheduledCount: 1 });
    const completed = transitionProject(active, 'painting', 'completed', at + 1);
    const archived = transitionProject(completed, 'painting', 'archived', at + 2);
    expect(listProjects(archived, 'completed', 'painting', 'updated')).toEqual([]);
    const restored = transitionProject(archived, 'painting', 'completed', at + 3);
    expect(listProjects(restored, 'completed', 'painting', 'updated')[0]?.scheduledAt).toBe(
      atLocalDay(now, 1, 9),
    );
    expect(restored.activity.slice(-4).map((event) => event.text)).toEqual([
      'Project started',
      'Project completed',
      'Project archived',
      'Project restored',
    ]);
    expect(transitionProject(original, 'missing', 'active', at)).toBe(original);
  });

  it('links notes and updates to the same timeline as Home and keeps Capture scoped', () => {
    const at = now.getTime();
    const added = addWorkNote(original, 'deck', '  Check stairs ', at);
    const note = added.notes.at(-1);
    if (!note) throw new Error('Missing note');
    expect(summarize(added).activity[0]).toMatchObject({
      kind: 'note',
      projectId: 'deck',
      noteId: note.id,
    });
    const edited = addWorkNote(added, 'deck', 'Check handrail', at + 1, note.id);
    expect(edited.notes.at(-1)?.text).toBe('Check handrail');
    expect(groupActivity(edited.activity, now)[0]?.label).toBe('Today');
    expect(
      deleteWorkNote(edited, 'deck', note.id, at + 2).notes.some((item) => item.id === note.id),
    ).toBe(false);
    expect(captureForProject('deck', 'before')).toEqual({
      pathname: '/capture',
      params: { projectId: 'deck', category: 'before' },
    });
  });
});
