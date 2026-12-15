import { atLocalDay, type PhotoAsset, type ProjectPhotoRecord, type Workspace } from './model';

export const photoPolishProject = 'dev-photo-polish';
export const syntheticBefore = 'shed-before';
export const syntheticAfter = 'shed-after';

const examples = [
  { asset: syntheticBefore, category: 'before' },
  { asset: syntheticAfter, category: 'after' },
  { asset: 'deck-detail', category: 'before' },
  { asset: 'deck', category: 'progress' },
  { asset: 'gate', category: 'after' },
  { asset: 'cabinets', category: 'progress' },
] as const satisfies readonly { asset: PhotoAsset; category: ProjectPhotoRecord['category'] }[];

export function addPhotoPolishFixture(workspace: Workspace, now: Date): Workspace {
  if (workspace.projects.some((project) => project.id === photoPolishProject)) return workspace;
  const photos = Array.from({ length: 7 }, (_, day) =>
    [...examples, ...examples].map(({ asset, category }, index): ProjectPhotoRecord => ({
      id: `${photoPolishProject}-${day}-${index}`,
      projectId: photoPolishProject,
      asset,
      category,
      at: atLocalDay(now, -day, 10, 12 - index),
      caption: '',
    })),
  ).flat();
  return {
    ...workspace,
    projects: [
      ...workspace.projects,
      {
        id: photoPolishProject,
        title: 'Photo polish demo',
        customerId: '',
        address: '',
        status: 'active',
        createdAt: atLocalDay(now, -6, 9),
        updatedAt: now.getTime(),
      },
    ],
    photos: [...workspace.photos, ...photos],
    comparisons: [
      ...workspace.comparisons,
      {
        id: 'dev-shed-restoration',
        projectId: photoPolishProject,
        beforeId: `${photoPolishProject}-0-0`,
        afterId: `${photoPolishProject}-0-1`,
      },
    ],
  };
}
