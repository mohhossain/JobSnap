export function actionBlocked(disabled: boolean, loading: boolean) {
  return disabled || loading;
}

export function progressPercent(value: number) {
  return Number.isFinite(value) ? Math.round(Math.max(0, Math.min(1, value)) * 100) : 0;
}

export const projectStatuses = {
  scheduled: { label: 'Scheduled', tone: 'info' },
  inProgress: { label: 'In progress', tone: 'warning' },
  completed: { label: 'Completed', tone: 'success' },
  archived: { label: 'Archived', tone: 'neutral' },
} as const;
