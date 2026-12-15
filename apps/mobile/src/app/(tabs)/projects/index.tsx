import { useState } from 'react';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowDownUp, ChevronRight, Plus } from 'lucide-react-native';
import { radii, sizing, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../../../design/theme';
import { ShellHeader } from '../../../navigation/screen';
import { Button } from '../../../ui/actions';
import { EmptyState, InlineAlert, Skeleton, StatusBadge } from '../../../ui/feedback';
import { Sheet } from '../../../ui/sheet';
import { SearchInput } from '../../../ui/forms';
import { Divider } from '../../../ui/layout';
import { Copy, Glyph, touchSize } from '../../../ui/primitives';
import {
  dateAndTime,
  filters,
  filterLabels,
  listProjects,
  photoRecords,
  relativeDay,
  type ProjectFilter,
  type ProjectSort,
} from '../../../workday/model';
import { ProjectPhoto } from '../../../workday/photos';
import { useWorkspace } from '../../../workday/store';

const sorts = [
  ['updated', 'Recently updated'],
  ['created', 'Recently created'],
  ['name', 'Project name'],
  ['schedule', 'Scheduled date'],
] as const;

export default function Projects() {
  const router = useRouter();
  const focused = useIsFocused();
  const { width } = useWindowDimensions();
  const { colors } = usePreviewTheme();
  const { filter: routeFilter } = useLocalSearchParams<{ filter?: ProjectFilter }>();
  const filter = routeFilter && filters.includes(routeFilter) ? routeFilter : 'active';
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<ProjectSort>();
  const [sortOpen, setSortOpen] = useState(false);
  const { workspace, mode, setMode } = useWorkspace();
  const currentSort = sort ?? (filter === 'scheduled' ? 'schedule' : 'updated');
  const projects = listProjects(workspace, filter, query, currentSort);
  const now = new Date();
  const create = () =>
    router.navigate({ pathname: '/workday/[panel]', params: { panel: 'new-job' } });
  return (
    <SafeAreaView
      aria-hidden={!focused}
      importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ShellHeader
        title="Projects"
        action={<Button label="New job" leadingIcon={Plus} variant="ghost" onPress={create} />}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <SearchInput
          label="Search projects"
          placeholder="Name, customer or address"
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
        />
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.filters}
        >
          {filters.map((item) => {
            const selected = item === filter;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                aria-pressed={selected}
                onPress={() => router.setParams({ filter: item })}
                style={[
                  styles.filter,
                  { borderBottomColor: selected ? colors.link : 'transparent' },
                ]}
              >
                <Copy
                  variant={selected ? 'control' : 'caption'}
                  tone={selected ? colors.link : colors.textSecondary}
                  style={width < 360 ? styles.compactFilterLabel : undefined}
                >
                  {filterLabels[item]}
                </Copy>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={styles.toolbar}>
          <Copy variant="caption" tone={colors.textSecondary}>
            {projects.length} {projects.length === 1 ? 'project' : 'projects'}
          </Copy>
          <Button
            label={sorts.find(([key]) => key === currentSort)?.[1] ?? 'Sort'}
            leadingIcon={ArrowDownUp}
            variant="ghost"
            onPress={() => setSortOpen((open) => !open)}
          />
        </View>
        <Sheet title="Sort projects" open={sortOpen} close={() => setSortOpen(false)}>
          {sorts.map(([key, label]) => (
            <Button
              key={key}
              label={label}
              variant={key === currentSort ? 'secondary' : 'ghost'}
              onPress={() => {
                setSort(key);
                setSortOpen(false);
              }}
            />
          ))}
        </Sheet>
        {mode === 'loading' ? (
          <View accessibilityLabel="Loading projects" aria-busy style={styles.sortOptions}>
            <Skeleton widths={['70%', '50%', '85%']} />
          </View>
        ) : mode === 'error' ? (
          <View style={styles.sortOptions}>
            <InlineAlert
              variant="error"
              title="Projects unavailable"
              message="Try loading the workspace again."
            />
            <Button label="Retry" variant="outline" onPress={() => setMode('populated')} />
          </View>
        ) : !workspace.projects.length ? (
          <EmptyState
            title="No jobs yet"
            action={{ label: 'Create your first job', onPress: create }}
          />
        ) : !projects.length ? (
          <EmptyState
            title={
              query.trim()
                ? 'No matching projects'
                : `No ${filterLabels[filter].toLowerCase()} projects`
            }
            {...(query.trim()
              ? { action: { label: 'Clear search', onPress: () => setQuery('') } }
              : { description: 'Choose another filter to see more jobs.' })}
          />
        ) : (
          projects.map((project) => {
            const photos = photoRecords(workspace, project.id);
            const customer = workspace.customers.find((item) => item.id === project.customerId);
            return (
              <View key={project.id}>
                <Divider />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${project.title}`}
                  onPress={() =>
                    router.navigate({
                      pathname: '/project-preview/[id]',
                      params: { id: project.id },
                    })
                  }
                  style={({ pressed }) => [
                    styles.row,
                    pressed && { backgroundColor: colors.surface },
                  ]}
                >
                  <ProjectPhoto record={photos[0]} decorative style={styles.photo} />
                  <View style={styles.info}>
                    <Copy variant="control">{project.title}</Copy>
                    {!!(customer?.name || project.address) && (
                      <Copy variant="caption" tone={colors.textSecondary}>
                        {customer?.name || project.address}
                      </Copy>
                    )}
                    <View style={styles.meta}>
                      <StatusBadge
                        status={project.status === 'active' ? 'inProgress' : project.status}
                        appearance="inline"
                      />
                      <Copy variant="caption" tone={colors.textSecondary}>
                        · {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
                      </Copy>
                    </View>
                    <Copy variant="caption" tone={colors.textSecondary}>
                      {project.status === 'scheduled' && project.scheduledAt !== undefined
                        ? dateAndTime(project.scheduledAt, now)
                        : `Updated ${relativeDay(project.updatedAt, now)}`}
                    </Copy>
                  </View>
                  <Glyph icon={ChevronRight} color={colors.textSecondary} />
                </Pressable>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: sizing.screenPadding, width: '100%', maxWidth: 560, alignSelf: 'center' },
  filters: { alignItems: 'stretch', marginTop: spacing.sm },
  compactFilterLabel: { fontSize: 12 },
  filter: {
    ...touchSize,
    paddingHorizontal: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 2,
  },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  sortOptions: { alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.sm },
  row: {
    ...touchSize,
    flexDirection: 'row',
    paddingVertical: spacing.md,
    gap: spacing.md,
    alignItems: 'center',
  },
  photo: { width: 56, height: 56, borderRadius: radii.button },
  info: { flex: 1, minWidth: 0 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
