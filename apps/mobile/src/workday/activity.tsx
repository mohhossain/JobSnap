import { Pressable, StyleSheet, View } from 'react-native';
import {
  CircleCheck,
  ClipboardList,
  FileText,
  Images,
  NotebookPen,
  RotateCw,
} from 'lucide-react-native';
import { radii, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { Copy, Glyph, touchSize } from '../ui/primitives';
import { formatTime, groupActivity, type Activity, type Workspace } from './model';
import { ProjectPhoto } from './photos';

const icons = {
  completed: CircleCheck,
  photos: Images,
  report: FileText,
  status: RotateCw,
  note: NotebookPen,
  created: ClipboardList,
};

export function ActivityList({
  workspace,
  events,
  showProject = false,
  onOpen,
}: {
  workspace: Workspace;
  events: Activity[];
  showProject?: boolean;
  onOpen: (event: Activity) => void;
}) {
  const { colors } = usePreviewTheme();
  const groups = groupActivity(events, new Date());
  return (
    <View style={styles.groups}>
      {groups.map((group) => (
        <View key={group.key}>
          <Copy variant="caption" tone={colors.textSecondary}>
            {group.label}
          </Copy>
          {group.events.map((event) => {
            const title = workspace.projects.find(
              (project) => project.id === event.projectId,
            )?.title;
            const records = workspace.photos.filter((photo) => event.photoIds?.includes(photo.id));
            const interactive =
              showProject ||
              event.kind === 'report' ||
              records.length > 0 ||
              workspace.notes.some((note) => note.id === event.noteId);
            const info = (
              <>
                <Glyph
                  icon={icons[event.kind]}
                  color={
                    event.kind === 'completed'
                      ? colors.successText
                      : event.kind === 'photos' || event.kind === 'report'
                        ? colors.link
                        : colors.textSecondary
                  }
                />
                <View style={styles.text}>
                  <Copy variant="control">{event.text}</Copy>
                  <Copy variant="caption" tone={colors.textSecondary}>
                    {showProject && title ? `${title} · ` : ''}
                    {formatTime(event.at)}
                  </Copy>
                  {records.length > 0 && (
                    <View style={styles.thumbnails}>
                      {records.slice(0, 3).map((photo) => (
                        <ProjectPhoto
                          key={photo.id}
                          record={photo}
                          style={styles.thumbnail}
                          decorative
                        />
                      ))}
                    </View>
                  )}
                </View>
              </>
            );
            return interactive ? (
              <Pressable
                key={event.id}
                accessibilityRole="button"
                onPress={() => onOpen(event)}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { backgroundColor: colors.surface },
                ]}
              >
                {info}
              </Pressable>
            ) : (
              <View key={event.id} style={styles.row}>
                {info}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { gap: spacing.sm },
  row: {
    ...touchSize,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
    gap: spacing.md,
  },
  text: { flex: 1, minWidth: 0 },
  thumbnails: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  thumbnail: { width: spacing.xxl, height: spacing.xxl, borderRadius: radii.button },
});
