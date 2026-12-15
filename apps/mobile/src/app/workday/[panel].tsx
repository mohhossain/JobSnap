import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sizing, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../../design/theme';
import { ShellHeader } from '../../navigation/screen';
import { Button } from '../../ui/actions';
import { EmptyState, InlineAlert, UploadStatus } from '../../ui/feedback';
import { Divider } from '../../ui/layout';
import { Copy } from '../../ui/primitives';
import { customerForNewJob, dateAndTime } from '../../workday/model';
import { ProjectForm } from '../../workday/project-form';
import { useWorkspace } from '../../workday/store';

function Notifications() {
  const { workspace } = useWorkspace();
  const { colors } = usePreviewTheme();
  const next = workspace.projects
    .filter((item) => item.scheduledAt !== undefined)
    .sort((a, b) => (a.scheduledAt ?? 0) - (b.scheduledAt ?? 0))[0];
  const uploads = workspace.uploads.filter(
    (item) => item.status === 'pending' || item.status === 'failed',
  );
  return (
    <>
      <Copy variant="caption" tone={colors.textSecondary}>
        Sample notifications
      </Copy>
      {next?.scheduledAt !== undefined && (
        <InlineAlert
          variant="info"
          title={next.title}
          message={dateAndTime(next.scheduledAt, new Date())}
        />
      )}
      {uploads.length > 0 && (
        <InlineAlert
          variant="warning"
          title="Photo uploads need attention"
          message="Review the simulated uploads from Home."
        />
      )}
      {!next && !uploads.length && <EmptyState title="You’re caught up" />}
    </>
  );
}

function UploadDetails() {
  const { workspace, changeUpload } = useWorkspace();
  const { colors } = usePreviewTheme();
  return (
    <>
      <Copy variant="caption" tone={colors.textSecondary}>
        Simulation only. No files are sent.
      </Copy>
      {!workspace.uploads.length && <EmptyState title="No simulated uploads" />}
      {workspace.uploads.map((upload) => {
        const project = workspace.projects.find(({ id }) => id === upload.projectId);
        return (
          <View key={upload.id} style={styles.uploadRow}>
            <Divider />
            <Copy variant="heading">{project?.title ?? 'Sample project'}</Copy>
            <Copy variant="caption" tone={colors.textSecondary}>
              {upload.photoCount} sample {upload.photoCount === 1 ? 'photo' : 'photos'}
            </Copy>
            <UploadStatus
              state={
                upload.status === 'uploading'
                  ? { kind: 'uploading', progress: 0.5 }
                  : { kind: upload.status === 'completed' ? 'complete' : upload.status }
              }
            />
            <View style={styles.actions}>
              {(upload.status === 'pending' || upload.status === 'failed') && (
                <Button
                  label={upload.status === 'pending' ? 'Start simulation' : 'Retry simulation'}
                  variant="outline"
                  onPress={() => changeUpload(upload.id, 'uploading')}
                />
              )}
              {upload.status === 'uploading' && (
                <>
                  <Button
                    label="Mark complete"
                    onPress={() => changeUpload(upload.id, 'completed')}
                  />
                  <Button
                    label="Simulate failure"
                    variant="outline"
                    onPress={() => changeUpload(upload.id, 'failed')}
                  />
                </>
              )}
            </View>
          </View>
        );
      })}
    </>
  );
}

const titles = {
  'new-job': 'New job',
  edit: 'Edit job',
  notifications: 'Notifications',
  uploads: 'Photo uploads',
} as const;

export default function WorkdayPanel() {
  const { panel, projectId, customerId } = useLocalSearchParams<{
    panel: string;
    projectId?: string;
    customerId?: string;
  }>();
  const router = useRouter();
  const { colors } = usePreviewTheme();
  const { workspace } = useWorkspace();
  const project = workspace.projects.find((item) => item.id === projectId);
  const initialCustomer = customerForNewJob(workspace, customerId);
  const title =
    panel === 'new-job' || panel === 'edit' || panel === 'notifications' || panel === 'uploads'
      ? titles[panel]
      : 'Unavailable';

  function close() {
    if (router.canDismiss()) router.dismiss();
    else router.replace('/');
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ShellHeader title={title} closeLabel={`Close ${title.toLowerCase()}`} onClose={close} />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {panel === 'new-job' ? (
          <ProjectForm
            {...(initialCustomer ? { initialCustomer } : {})}
            onSave={(id) => router.replace({ pathname: '/project-preview/[id]', params: { id } })}
          />
        ) : panel === 'edit' && project ? (
          <ProjectForm project={project} onSave={close} />
        ) : (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            {panel === 'notifications' ? (
              <Notifications />
            ) : panel === 'uploads' ? (
              <UploadDetails />
            ) : (
              <EmptyState title="Panel unavailable" />
            )}
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    padding: sizing.screenPadding,
    gap: spacing.lg,
  },
  uploadRow: { gap: spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
