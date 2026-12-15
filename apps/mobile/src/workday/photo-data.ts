import type { Category, PhotoAsset, PhotoComparison, ProjectPhotoRecord, Workspace } from './model';

export const photoCategories = [
  { value: 'before', label: 'Before' },
  { value: 'progress', label: 'Progress' },
  { value: 'after', label: 'After' },
] as const;
export const sampleAssets = ['deck', 'gate', 'cabinets', 'deck-detail'] as const;

export function captureContext(workspace: Workspace, projectId: unknown, category: unknown) {
  return {
    projectId: workspace.projects.find(
      (project) => project.id === projectId && project.status !== 'archived',
    )?.id,
    category: photoCategories.find((item) => item.value === category)?.value ?? 'before',
  };
}

export type CaptureSession = { id: string; sequence: number; records: ProjectPhotoRecord[] };
export const newCaptureSession = (id: string): CaptureSession => ({ id, sequence: 0, records: [] });

export function capturePhoto(
  session: CaptureSession,
  projectId: string,
  category: Category,
  asset: PhotoAsset,
  at: number,
): CaptureSession {
  if (session.records.some((record) => record.projectId !== projectId)) return session;
  return {
    ...session,
    sequence: session.sequence + 1,
    records: [
      ...session.records,
      { id: `${session.id}-${session.sequence}`, projectId, category, asset, at, caption: '' },
    ],
  };
}

export function editCapture(
  session: CaptureSession,
  ids: readonly string[],
  changes: { category?: Category; caption?: string } | null,
): CaptureSession {
  return { ...session, records: editRecords(session.records, ids, changes) };
}

function editRecords(
  records: ProjectPhotoRecord[],
  ids: readonly string[],
  changes: { category?: Category; caption?: string } | null,
) {
  const selected = new Set(ids);
  if (!changes) return records.filter((photo) => !selected.has(photo.id));
  return records.map((photo) =>
    selected.has(photo.id)
      ? {
          ...photo,
          ...changes,
          caption: changes.caption?.trim().slice(0, 280) ?? photo.caption,
        }
      : photo,
  );
}

export function photoCounts(records: ProjectPhotoRecord[]) {
  const counts = { all: records.length, before: 0, progress: 0, after: 0 };
  for (const photo of records) counts[photo.category]++;
  return counts;
}

export function saveCapturedPhotos(
  workspace: Workspace,
  session: CaptureSession,
  at: number,
): Workspace {
  const projectId = session.records[0]?.projectId;
  const project = workspace.projects.find(
    (item) => item.id === projectId && item.status !== 'archived',
  );
  if (!project || session.records.some((record) => record.projectId !== project.id))
    return workspace;
  const known = new Set(workspace.photos.map((photo) => photo.id));
  const records = session.records.filter((photo) => {
    if (known.has(photo.id)) return false;
    known.add(photo.id);
    return true;
  });
  if (!records.length) return workspace;
  return {
    ...workspace,
    photos: [...records, ...workspace.photos],
    projects: workspace.projects.map((item) =>
      item.id === project.id ? { ...item, updatedAt: at } : item,
    ),
    activity: [
      {
        id: `photos-${records[0]?.id}`,
        projectId: project.id,
        kind: 'photos',
        at,
        text: `Added ${records.length} ${records.length === 1 ? 'photo' : 'photos'}`,
        photoIds: records.map((photo) => photo.id),
      },
      ...workspace.activity,
    ],
  };
}

export function comparisonPhotos(records: ProjectPhotoRecord[], comparison: PhotoComparison) {
  const before = records.find(
    (photo) =>
      photo.id === comparison.beforeId &&
      photo.projectId === comparison.projectId &&
      photo.category === 'before',
  );
  const after = records.find(
    (photo) =>
      photo.id === comparison.afterId &&
      photo.projectId === comparison.projectId &&
      photo.category === 'after',
  );
  return before && after ? { before, after } : undefined;
}

export function saveComparison(workspace: Workspace, comparison: PhotoComparison): Workspace {
  if (
    !comparisonPhotos(workspace.photos, comparison) ||
    workspace.comparisons.some(
      (item) => item.id === comparison.id && item.projectId !== comparison.projectId,
    )
  )
    return workspace;
  const existing = workspace.comparisons.some((item) => item.id === comparison.id);
  return {
    ...workspace,
    comparisons: existing
      ? workspace.comparisons.map((item) => (item.id === comparison.id ? comparison : item))
      : [...workspace.comparisons, comparison],
  };
}

export function updatePhotos(
  workspace: Workspace,
  projectId: string,
  ids: readonly string[],
  changes: { category?: Category; caption?: string } | null,
): Workspace {
  const requested = new Set(ids);
  const applicable = workspace.photos
    .filter((photo) => photo.projectId === projectId && requested.has(photo.id))
    .map(({ id }) => id);
  if (!applicable.length) return workspace;
  const photos = editRecords(workspace.photos, applicable, changes);
  const remaining = new Set(photos.map((photo) => photo.id));
  return {
    ...workspace,
    photos,
    comparisons: workspace.comparisons.filter((comparison) => comparisonPhotos(photos, comparison)),
    activity: changes
      ? workspace.activity
      : workspace.activity.flatMap((event) => {
          if (event.projectId !== projectId || !event.photoIds?.some((id) => !remaining.has(id)))
            return [event];
          const photoIds = event.photoIds.filter((id) => remaining.has(id));
          if (!photoIds.length) return [];
          return [
            {
              ...event,
              photoIds,
              text: `Added ${photoIds.length} ${photoIds.length === 1 ? 'photo' : 'photos'}`,
            },
          ];
        }),
  };
}
