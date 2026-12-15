import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Camera, ChevronRight, Plus, Upload } from 'lucide-react-native';
import { productConfig } from '@jobsnap/core';
import { radii, sizing, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../../design/theme';
import { Button, IconButton } from '../../ui/actions';
import { EmptyState, InlineAlert, Skeleton, StatusBadge } from '../../ui/feedback';
import { Divider, SectionHeader } from '../../ui/layout';
import { Copy, Glyph, touchSize } from '../../ui/primitives';
import {
  captureForProject,
  dateAndTime,
  calendarDetail,
  photoRecords,
  relativeDay,
  summarize,
  type Project,
} from '../../workday/model';
import { ActivityList } from '../../workday/activity';
import { ProjectPhoto } from '../../workday/photos';
import { useWorkspace } from '../../workday/store';

const dayLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short' });
function photoLabel(count: number) {
  return `${count} ${count === 1 ? 'photo' : 'photos'}`;
}

export default function Home() {
  const { colors } = usePreviewTheme();
  const router = useRouter();
  const focused = useIsFocused();
  const { workspace, mode, setMode } = useWorkspace();
  const { width } = useWindowDimensions();
  const now = new Date();
  const summary = summarize(workspace);
  const { featured } = summary;
  const pendingCount = summary.attention
    .filter(({ status }) => status === 'pending')
    .reduce((total, item) => total + item.photoCount, 0);
  const failures = summary.attention.some(({ status }) => status === 'failed');
  const attentionLabel = failures
    ? 'Uploads need attention'
    : `${photoLabel(pendingCount)} pending upload`;
  const newJob = () =>
    router.navigate({ pathname: '/workday/[panel]', params: { panel: 'new-job' } });
  const openProject = (project: Project) =>
    router.navigate({ pathname: '/project-preview/[id]', params: { id: project.id } });

  return (
    <SafeAreaView
      aria-hidden={!focused}
      importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}
      edges={['top', 'left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <View style={[styles.headerBorder, { borderBottomColor: colors.divider }]}>
        <View style={styles.header}>
          <Copy
            variant="heading"
            accessibilityRole="header"
            accessibilityLabel={productConfig.name}
          >
            Job
            <Copy variant="heading" tone={colors.link}>
              Snap
            </Copy>
          </Copy>
          <View style={styles.headerActions}>
            <IconButton
              icon={Bell}
              accessibilityLabel="Notifications"
              onPress={() =>
                router.navigate({
                  pathname: '/workday/[panel]',
                  params: { panel: 'notifications' },
                })
              }
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              onPress={() => router.navigate('/profile')}
              style={({ pressed }) => [
                styles.avatarAction,
                { backgroundColor: pressed ? colors.surface : 'transparent' },
              ]}
            >
              <View style={[styles.avatar, { backgroundColor: colors.selectedSurface }]}>
                <Copy variant="caption" tone={colors.selectedText}>
                  ML
                </Copy>
              </View>
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.overview}>
          <View style={styles.workdayText}>
            <Copy variant="caption" tone={colors.textSecondary}>
              {dayLabel.format(now)}
            </Copy>
            <Copy
              variant="title"
              accessibilityRole="header"
              aria-level={2}
              style={width < 360 && styles.narrowTitle}
            >
              Your workday
            </Copy>
            {mode !== 'loading' && mode !== 'error' && !summary.empty && (
              <Copy variant="caption" tone={colors.textSecondary}>
                {summary.activeCount} Active · {summary.scheduledCount} Scheduled
              </Copy>
            )}
          </View>
          {!summary.empty && mode !== 'loading' && mode !== 'error' && (
            <Button label="New job" leadingIcon={Plus} onPress={newJob} />
          )}
        </View>

        {mode === 'loading' ? (
          <View
            accessibilityLabel="Loading workday"
            accessibilityState={{ busy: true }}
            style={styles.section}
          >
            <Skeleton widths={['50%', '32%']} />
            <View
              style={[styles.hero, { backgroundColor: colors.divider, borderRadius: radii.card }]}
            />
            <Skeleton widths={['72%', '48%']} />
          </View>
        ) : mode === 'error' ? (
          <View style={styles.section}>
            <InlineAlert
              variant="error"
              title="Workday unavailable"
              message="Try loading the sample workspace again."
            />
            <View style={styles.actionRow}>
              <Button label="Retry" variant="outline" onPress={() => setMode('populated')} />
            </View>
          </View>
        ) : summary.empty ? (
          <EmptyState
            title="No jobs yet"
            description="Create a job to start documenting your work."
            action={{ label: 'Create your first job', onPress: newJob }}
          />
        ) : (
          <>
            {mode === 'offline' && (
              <InlineAlert
                variant="warning"
                title="Offline simulation"
                message="The sample workspace is available for this session."
              />
            )}
            {(pendingCount > 0 || failures) && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={attentionLabel}
                onPress={() =>
                  router.navigate({ pathname: '/workday/[panel]', params: { panel: 'uploads' } })
                }
                style={({ pressed }) => [
                  styles.attention,
                  {
                    backgroundColor: pressed || failures ? colors.warningSurface : 'transparent',
                  },
                ]}
              >
                <Glyph icon={Upload} color={colors.warningText} />
                <Copy variant="control" tone={colors.warningText} style={styles.flex}>
                  {attentionLabel}
                </Copy>
                <Glyph icon={ChevronRight} color={colors.warningText} />
              </Pressable>
            )}

            {featured && (
              <View style={styles.section}>
                <SectionHeader
                  title="Continue working"
                  action={{
                    label: 'View all',
                    onPress: () =>
                      router.navigate({ pathname: '/projects', params: { filter: 'active' } }),
                  }}
                />
                <View
                  style={[
                    styles.feature,
                    { backgroundColor: colors.surface, borderColor: colors.divider },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${featured.title}`}
                    onPress={() => openProject(featured)}
                    style={({ pressed }) => pressed && { backgroundColor: colors.background }}
                  >
                    <ProjectPhoto
                      record={photoRecords(workspace, featured.id)[0]}
                      style={styles.hero}
                    />
                    <View style={styles.featureBody}>
                      <View style={styles.detailRow}>
                        <View style={styles.flex}>
                          <Copy variant="heading" style={styles.featureTitle}>
                            {featured.title}
                          </Copy>
                          <Copy variant="caption" tone={colors.textSecondary}>
                            {featured.address}
                          </Copy>
                        </View>
                        <Glyph icon={ChevronRight} color={colors.textSecondary} />
                      </View>
                      <View style={styles.inline}>
                        <StatusBadge status="inProgress" appearance="inline" />
                        <Copy variant="caption" tone={colors.textSecondary}>
                          · {photoLabel(photoRecords(workspace, featured.id).length)}
                        </Copy>
                      </View>
                    </View>
                  </Pressable>
                  <View style={[styles.featureFooter, { borderTopColor: colors.divider }]}>
                    <Copy variant="caption" style={styles.flex} tone={colors.textSecondary}>
                      Updated{' '}
                      {relativeDay(featured.updatedAt, now).replace(/^(Today|Yesterday)/, (day) =>
                        day.toLowerCase(),
                      )}
                    </Copy>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Add photos"
                      onPress={() => router.navigate(captureForProject(featured.id))}
                      style={({ pressed }) => [
                        styles.captureAction,
                        pressed && { backgroundColor: colors.selectedSurface },
                      ]}
                    >
                      <Glyph icon={Camera} color={colors.link} />
                      <Copy variant="control" tone={colors.link}>
                        Add photos
                      </Copy>
                    </Pressable>
                  </View>
                </View>

                {summary.additional.map((project) => (
                  <View key={project.id}>
                    <Divider />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${project.title}`}
                      onPress={() => openProject(project)}
                      style={({ pressed }) => [
                        styles.jobRow,
                        pressed && { backgroundColor: colors.surface },
                      ]}
                    >
                      <ProjectPhoto
                        record={photoRecords(workspace, project.id)[0]}
                        decorative
                        style={styles.thumbnail}
                      />
                      <View style={styles.flex}>
                        <Copy variant="control">{project.title}</Copy>
                        <Copy variant="caption" tone={colors.textSecondary}>
                          {project.address ? `${project.address} · ` : ''}
                          {photoLabel(photoRecords(workspace, project.id).length)}
                        </Copy>
                      </View>
                      <Glyph icon={ChevronRight} color={colors.textSecondary} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {summary.upcoming.length > 0 && (
              <View style={styles.section}>
                <SectionHeader
                  title="Up next"
                  action={{
                    label: 'View all',
                    onPress: () =>
                      router.navigate({ pathname: '/projects', params: { filter: 'scheduled' } }),
                  }}
                />
                {summary.upcoming.map((project) => {
                  if (project.scheduledAt === undefined) return null;
                  const date = new Date(project.scheduledAt);
                  return (
                    <View key={project.id}>
                      <Divider />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${project.title}, ${dateAndTime(project.scheduledAt, now)}`}
                        onPress={() => openProject(project)}
                        style={({ pressed }) => [
                          styles.jobRow,
                          pressed && { backgroundColor: colors.surface },
                        ]}
                      >
                        <View
                          style={[
                            styles.calendar,
                            { borderColor: colors.divider, backgroundColor: colors.surface },
                          ]}
                        >
                          <Copy variant="caption" tone={colors.textSecondary} style={styles.month}>
                            {monthLabel.format(date).toUpperCase()}
                          </Copy>
                          <Copy variant="heading">{date.getDate()}</Copy>
                        </View>
                        <View style={styles.flex}>
                          <Copy variant="control">{project.title}</Copy>
                          <Copy variant="caption" tone={colors.textSecondary}>
                            {calendarDetail(project.scheduledAt, now)}
                          </Copy>
                        </View>
                        <Glyph icon={ChevronRight} color={colors.textSecondary} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}

            {summary.activity.length > 0 && (
              <View style={styles.section}>
                <SectionHeader title="Recent activity" />
                <ActivityList
                  workspace={workspace}
                  events={summary.activity}
                  showProject
                  onOpen={(event) =>
                    router.navigate({
                      pathname: '/project-preview/[id]',
                      params: {
                        id: event.projectId,
                        section:
                          event.kind === 'report'
                            ? 'report'
                            : event.kind === 'photos'
                              ? 'photos'
                              : event.noteId
                                ? 'notes'
                                : 'timeline',
                        ...(event.noteId ? { note: event.noteId } : {}),
                      },
                    })
                  }
                />
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;
const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerBorder: { borderBottomWidth: StyleSheet.hairlineWidth },
  header: {
    ...column,
    minHeight: sizing.primaryButton,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingStart: sizing.screenPadding,
    paddingEnd: spacing.sm,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  avatarAction: {
    ...touchSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
  },
  avatar: {
    width: spacing.xxl,
    height: spacing.xxl,
    borderRadius: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    ...column,
    padding: sizing.screenPadding,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  overview: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  narrowTitle: { fontSize: 24, lineHeight: 32 },
  workdayText: { flexGrow: 1, flexBasis: 146, gap: spacing.xs },
  attention: {
    ...touchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.button,
    paddingVertical: spacing.xs,
  },
  section: { gap: spacing.xs },
  actionRow: { alignItems: 'flex-start', paddingTop: spacing.sm },
  feature: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.card },
  hero: { width: '100%', aspectRatio: 2.2, borderRadius: 0 },
  featureBody: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.xs },
  featureTitle: { fontSize: 18, lineHeight: 24 },
  captureAction: {
    ...touchSize,
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    borderRadius: radii.button,
  },
  featureFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  inline: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  jobRow: {
    ...touchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  thumbnail: { width: sizing.touchTarget, height: sizing.touchTarget, borderRadius: spacing.xs },
  calendar: {
    minWidth: sizing.touchTarget,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.button,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  month: { fontSize: 11, lineHeight: 14 },
});
