export type Customer = {
  id: string;
  name: string;
  company?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  archived?: boolean;
};
export type LiveStatus = 'active' | 'scheduled' | 'completed';
export type ProjectStatus = LiveStatus | 'archived';
export type Category = 'before' | 'progress' | 'after';
export type PhotoAsset =
  'deck' | 'gate' | 'cabinets' | 'deck-detail' | 'shed-before' | 'shed-after';
export type Project = {
  id: string;
  title: string;
  address: string;
  customerId: string;
  status: ProjectStatus;
  previousStatus?: LiveStatus;
  createdAt: number;
  updatedAt: number;
  scheduledAt?: number;
  description?: string;
  reportPrepared?: boolean;
};
export type ProjectPhotoRecord = {
  id: string;
  projectId: string;
  category: Category;
  asset: PhotoAsset;
  at: number;
  caption: string;
};
export type PhotoComparison = { id: string; projectId: string; beforeId: string; afterId: string };
export type Note = { id: string; projectId: string; text: string; at: number; updatedAt?: number };
export type Activity = {
  id: string;
  projectId: string;
  kind: 'completed' | 'photos' | 'report' | 'status' | 'note' | 'created';
  text: string;
  at: number;
  photoIds?: string[];
  noteId?: string;
};
export type Upload = {
  id: string;
  projectId: string;
  photoCount: number;
  status: 'pending' | 'uploading' | 'failed' | 'completed';
};
export type WorkspaceMode = 'populated' | 'empty' | 'loading' | 'error' | 'offline';
export type Workspace = {
  projects: Project[];
  customers: Customer[];
  activity: Activity[];
  uploads: Upload[];
  photos: ProjectPhotoRecord[];
  comparisons: PhotoComparison[];
  notes: Note[];
};

const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

export function atLocalDay(now: Date, offset: number, hours: number, minutes = 0): number {
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offset,
    hours,
    minutes,
  ).getTime();
}

export function relativeDay(value: number, now: Date) {
  const day = new Date(value);
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  if (start === atLocalDay(now, 0, 0)) return 'Today';
  if (start === atLocalDay(now, 1, 0)) return 'Tomorrow';
  if (start === atLocalDay(now, -1, 0)) return 'Yesterday';
  return shortDate.format(day);
}

export function dateAndTime(value: number, now: Date) {
  return `${relativeDay(value, now)} · ${clock.format(value)}`;
}

export function summarize(workspace: Workspace) {
  const active = workspace.projects
    .filter((project) => project.status === 'active')
    .sort((a, b) => b.updatedAt - a.updatedAt);
  const scheduled = workspace.projects
    .filter((project) => project.status === 'scheduled' && project.scheduledAt !== undefined)
    .sort((a, b) => (a.scheduledAt ?? 0) - (b.scheduledAt ?? 0));
  const attention = workspace.uploads.filter((upload) => upload.status !== 'completed');
  return {
    activeCount: active.length,
    scheduledCount: scheduled.length,
    featured: active[0],
    additional: active.slice(1, 3),
    upcoming: scheduled.slice(0, 2),
    activity: [...workspace.activity].sort((a, b) => b.at - a.at).slice(0, 3),
    attention,
    empty:
      active.length === 0 &&
      scheduled.length === 0 &&
      workspace.activity.length === 0 &&
      attention.length === 0,
  };
}

export const captureForProject = (id: string, category?: Category) => ({
  pathname: '/capture' as const,
  params: { projectId: id, ...(category ? { category } : {}) },
});

export const emptyWorkspace: Workspace = {
  projects: [],
  customers: [],
  activity: [],
  uploads: [],
  photos: [],
  comparisons: [],
  notes: [],
};

export const filters = ['all', 'active', 'scheduled', 'completed', 'archived'] as const;
export type ProjectFilter = (typeof filters)[number];
export const filterLabels = {
  all: 'All',
  active: 'Active',
  scheduled: 'Scheduled',
  completed: 'Completed',
  archived: 'Archived',
};
export type ProjectSort = 'updated' | 'created' | 'name' | 'schedule';

export function listProjects(
  workspace: Workspace,
  filter: ProjectFilter,
  query: string,
  sort: ProjectSort,
) {
  const needle = query.trim().toLowerCase();
  const customers = new Map(workspace.customers.map(({ id, name }) => [id, name]));
  return workspace.projects
    .filter(
      (p) =>
        (filter === 'all' || p.status === filter) &&
        [p.title, p.address, p.id, customers.get(p.customerId) ?? ''].some((value) =>
          value.toLowerCase().includes(needle),
        ),
    )
    .sort((a, b) => {
      if (sort === 'name') return a.title.localeCompare(b.title);
      if (sort === 'created') return b.createdAt - a.createdAt;
      if (sort === 'schedule')
        return (
          (a.scheduledAt ?? Infinity) - (b.scheduledAt ?? Infinity) || b.updatedAt - a.updatedAt
        );
      return b.updatedAt - a.updatedAt;
    });
}

export const photoRecords = (workspace: Workspace, projectId: string) =>
  workspace.photos.filter((photo) => photo.projectId === projectId).sort((a, b) => b.at - a.at);
export const formatTime = (value: number) => clock.format(value);
export const formatDate = (value: number) => shortDate.format(value);
export const calendarDetail = (value: number, now: Date) => {
  const day = relativeDay(value, now);
  return day === 'Today' || day === 'Tomorrow'
    ? `${day} · ${clock.format(value)}`
    : clock.format(value);
};

export function groupActivity(activity: Activity[], now: Date) {
  const days = new Map<string, { label: string; events: Activity[] }>();
  for (const event of [...activity].sort((a, b) => b.at - a.at)) {
    const day = new Date(event.at).toDateString();
    const group = days.get(day) ?? { label: relativeDay(event.at, now), events: [] };
    group.events.push(event);
    days.set(day, group);
  }
  return [...days.entries()].map(([key, group]) => ({ key, ...group }));
}

export type JobDraft = {
  title: string;
  customerId: string;
  newCustomer: string;
  address: string;
  description: string;
  scheduled: boolean;
  date: string;
  time: string;
};
export const blankDraft: JobDraft = {
  title: '',
  customerId: '',
  newCustomer: '',
  address: '',
  description: '',
  scheduled: false,
  date: '',
  time: '',
};
export function localDateText(value: number) {
  const date = new Date(value);
  const pad = (part: number) => String(part).padStart(2, '0');
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

export function draftFor(project: Project): JobDraft {
  return {
    ...blankDraft,
    title: project.title,
    customerId: project.customerId,
    address: project.address,
    description: project.description ?? '',
    scheduled: project.status === 'scheduled',
    ...(project.scheduledAt === undefined ? {} : localDateText(project.scheduledAt)),
  };
}

export function reuseCustomerAddress(draft: JobDraft, customer: Customer): JobDraft {
  return customer.address ? { ...draft, address: customer.address } : draft;
}

export function validateDraft(draft: JobDraft, now: Date, existing?: Project) {
  const errors: Partial<Record<'title' | 'date' | 'time', string>> = {};
  if (!draft.title.trim()) errors.title = 'Enter a project name.';
  if (!draft.scheduled) return { errors, scheduledAt: undefined };
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(draft.date);
  const timeParts = /^(\d{2}):(\d{2})$/.exec(draft.time);
  const year = Number(dateParts?.[1]),
    month = Number(dateParts?.[2]),
    day = Number(dateParts?.[3]);
  const hours = Number(timeParts?.[1]),
    minutes = Number(timeParts?.[2]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day)
    errors.date = 'Choose a valid date.';
  if (!timeParts || hours > 23 || minutes > 59) errors.time = 'Choose a valid time.';
  if (errors.date || errors.time) return { errors, scheduledAt: undefined };
  const scheduledAt = new Date(year, month - 1, day, hours, minutes).getTime();
  if (new Date(scheduledAt).getHours() !== hours) errors.time = 'This local time is unavailable.';
  else if (scheduledAt < now.getTime() && scheduledAt !== existing?.scheduledAt)
    errors.time = 'Choose a future time.';
  return { errors, scheduledAt };
}

function appendEvent(
  workspace: Workspace,
  projectId: string,
  kind: Activity['kind'],
  text: string,
  at: number,
  noteId?: string,
): Workspace {
  return {
    ...workspace,
    activity: [
      ...workspace.activity,
      {
        id: `event-${workspace.activity.length + 1}`,
        projectId,
        kind,
        text,
        at,
        ...(noteId ? { noteId } : {}),
      },
    ],
  };
}

export const nextProjectId = (workspace: Workspace) =>
  `sample-job-${workspace.projects.length + 1}`;

export const nextCustomerId = (workspace: Workspace) =>
  `sample-customer-${workspace.customers.length + 1}`;

export function customerForNewJob(workspace: Workspace, value: unknown): Customer | undefined {
  return workspace.customers.find((customer) => customer.id === value && !customer.archived);
}

export function saveMockJob(
  workspace: Workspace,
  draft: JobDraft,
  now: Date,
  id = nextProjectId(workspace),
  edit = false,
): Workspace {
  const previous = workspace.projects.find((item) => item.id === id);
  if (edit !== Boolean(previous)) return workspace;
  const { errors, scheduledAt } = validateDraft(draft, now, previous);
  if (Object.keys(errors).length) return workspace;
  const name = draft.newCustomer.trim();
  const existing = name
    ? workspace.customers.find(
        (customer) => !customer.archived && customer.name.toLowerCase() === name.toLowerCase(),
      )
    : workspace.customers.find(
        (customer) =>
          customer.id === draft.customerId &&
          (!customer.archived || customer.id === previous?.customerId),
      );
  if (!name && draft.customerId && !existing) return workspace;
  const customer = existing ?? (name ? { id: nextCustomerId(workspace), name } : undefined);
  const status =
    previous && (previous.status === 'archived' || previous.status === 'completed')
      ? previous.status
      : draft.scheduled
        ? 'scheduled'
        : 'active';
  const retainedSchedule = scheduledAt ?? previous?.scheduledAt;
  const project: Project = {
    ...previous,
    id,
    status,
    title: draft.title.trim(),
    customerId: customer?.id ?? '',
    address: draft.address.trim(),
    createdAt: previous?.createdAt ?? now.getTime(),
    updatedAt: now.getTime(),
    ...(retainedSchedule === undefined ? {} : { scheduledAt: retainedSchedule }),
    description: draft.description.trim(),
  };
  return appendEvent(
    {
      ...workspace,
      customers: customer && !existing ? [...workspace.customers, customer] : workspace.customers,
      projects: previous
        ? workspace.projects.map((item) => (item.id === id ? project : item))
        : [...workspace.projects, project],
    },
    id,
    previous ? 'status' : 'created',
    previous
      ? status === 'scheduled'
        ? 'Schedule updated'
        : 'Project details updated'
      : status === 'scheduled'
        ? 'Project scheduled'
        : 'Project created',
    now.getTime(),
  );
}

export const createMockJob = (workspace: Workspace, draft: JobDraft, now: Date) =>
  saveMockJob(workspace, draft, now);

export function statusOptions(
  project: Project,
): { status: ProjectStatus; label: string; confirmation?: string }[] {
  if (project.status === 'archived')
    return [
      {
        status: project.previousStatus ?? 'active',
        label: 'Restore project',
        confirmation: 'The job will return to its previous status.',
      },
    ];
  return [
    project.status === 'active'
      ? {
          status: 'completed',
          label: 'Complete project',
          confirmation: 'The job will move from Active to Completed.',
        }
      : {
          status: 'active',
          label: project.status === 'scheduled' ? 'Start project' : 'Reopen project',
        },
    {
      status: 'archived',
      label: 'Archive project',
      confirmation: 'The job will move to Archived. Its photos and notes will remain available.',
    },
  ];
}

export function transitionProject(
  workspace: Workspace,
  id: string,
  status: ProjectStatus,
  at: number,
) {
  const previous = workspace.projects.find((project) => project.id === id);
  if (!previous || !statusOptions(previous).some((option) => option.status === status))
    return workspace;
  const project = { ...previous };
  delete project.previousStatus;
  const changed: Project = {
    ...project,
    status,
    updatedAt: at,
    ...(status === 'archived' && previous.status !== 'archived'
      ? { previousStatus: previous.status }
      : {}),
  };
  const text =
    previous.status === 'archived'
      ? 'Project restored'
      : status === 'archived'
        ? 'Project archived'
        : status === 'completed'
          ? 'Project completed'
          : previous.status === 'completed'
            ? 'Project reopened'
            : 'Project started';
  return appendEvent(
    { ...workspace, projects: workspace.projects.map((item) => (item.id === id ? changed : item)) },
    id,
    status === 'completed' ? 'completed' : 'status',
    text,
    at,
  );
}

export function addWorkNote(
  workspace: Workspace,
  id: string,
  text: string,
  at: number,
  noteId?: string,
) {
  if (!text.trim() || !workspace.projects.some((project) => project.id === id)) return workspace;
  const existing = workspace.notes.find((note) => note.id === noteId && note.projectId === id);
  if (noteId && !existing) return workspace;
  const note: Note = existing
    ? { ...existing, text: text.trim(), updatedAt: at }
    : { id: `note-${workspace.activity.length + 1}`, projectId: id, text: text.trim(), at };
  return appendEvent(
    {
      ...workspace,
      projects: workspace.projects.map((project) =>
        project.id === id ? { ...project, updatedAt: at } : project,
      ),
      notes: existing
        ? workspace.notes.map((item) => (item.id === note.id ? note : item))
        : [...workspace.notes, note],
    },
    id,
    'note',
    existing ? 'Work note updated' : 'Work note added',
    at,
    note.id,
  );
}

export function deleteWorkNote(workspace: Workspace, id: string, noteId: string, at: number) {
  if (!workspace.notes.some((note) => note.id === noteId && note.projectId === id))
    return workspace;
  return appendEvent(
    {
      ...workspace,
      notes: workspace.notes.filter((note) => note.id !== noteId),
      projects: workspace.projects.map((project) =>
        project.id === id ? { ...project, updatedAt: at } : project,
      ),
    },
    id,
    'note',
    'Work note removed',
    at,
  );
}
