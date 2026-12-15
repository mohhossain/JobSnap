import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, Ellipsis } from 'lucide-react-native';
import { sizing, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../../design/theme';
import { ShellHeader } from '../../navigation/screen';
import { Button, IconButton } from '../../ui/actions';
import { ConfirmationDialog } from '../../ui/confirmation';
import { EmptyState, StatusBadge } from '../../ui/feedback';
import { Sheet } from '../../ui/sheet';
import { PhotoTabs } from '../../workday/photo-controls';
import { TextArea } from '../../ui/forms';
import { Divider, ListItem, SectionHeader } from '../../ui/layout';
import { Copy } from '../../ui/primitives';
import { ActivityList } from '../../workday/activity';
import {
  captureForProject,
  dateAndTime,
  formatDate,
  photoRecords,
  statusOptions,
  type Activity,
  type Category,
  type Note,
  type ProjectPhotoRecord,
} from '../../workday/model';
import { PhotoGrid, ProjectGallery, type GalleryFilter } from '../../workday/gallery';
import { useWorkspace } from '../../workday/store';

const sections = [
  { value: 'overview', label: 'Overview' },
  { value: 'photos', label: 'Photos' },
  { value: 'timeline', label: 'Timeline' },
] as const;
type Section = (typeof sections)[number]['value'];

function Notes({ projectId, selectedNote }: { projectId: string; selectedNote?: string }) {
  const { colors } = usePreviewTheme();
  const { workspace, saveNote, removeNote } = useWorkspace();
  const notes = workspace.notes
    .filter((note) => note.projectId === projectId)
    .sort((a, b) => b.at - a.at);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  function edit(note?: Note) {
    setEditing(note?.id ?? 'new');
    setDraft(note?.text ?? '');
  }
  return (
    <View style={styles.section}>
      <SectionHeader title="Work notes" action={{ label: 'Add note', onPress: () => edit() }} />
      {editing && (
        <View style={styles.section}>
          <TextArea
            label={editing === 'new' ? 'New work note' : 'Edit work note'}
            value={draft}
            onChangeText={setDraft}
            maxLength={1000}
          />
          <View style={styles.row}>
            <Button
              label="Save note"
              disabled={!draft.trim()}
              onPress={() => {
                saveNote(projectId, draft, editing === 'new' ? undefined : editing);
                setEditing(null);
              }}
            />
            <Button label="Cancel" variant="ghost" onPress={() => setEditing(null)} />
          </View>
        </View>
      )}
      {!notes.length && !editing && (
        <Copy variant="caption" tone={colors.textSecondary}>
          No work notes yet.
        </Copy>
      )}
      {[...notes]
        .sort((a, b) => Number(b.id === selectedNote) - Number(a.id === selectedNote))
        .map((note) => (
          <View key={note.id} style={styles.section}>
            <Divider />
            <Copy>{note.text}</Copy>
            <Copy variant="caption" tone={colors.textSecondary}>
              {dateAndTime(note.updatedAt ?? note.at, new Date())}
              {note.updatedAt ? ' · Edited' : ''}
            </Copy>
            <View style={styles.row}>
              <Button label="Edit note" variant="ghost" onPress={() => edit(note)} />
              <ConfirmationDialog
                title="Delete this note?"
                message="The note content will be removed from this session."
                confirmLabel="Delete note"
                destructive
                onConfirm={() => {
                  removeNote(projectId, note.id);
                  if (editing === note.id) setEditing(null);
                }}
              >
                {(open) => <Button label="Delete note" variant="ghost" onPress={open} />}
              </ConfirmationDialog>
            </View>
          </View>
        ))}
    </View>
  );
}

export default function ProjectWorkspace() {
  const {
    id,
    section: routeSection,
    photo: photoId,
    note: noteId,
    returnSection,
  } = useLocalSearchParams<{
    id: string;
    section?: string;
    photo?: string;
    note?: string;
    returnSection?: Section;
  }>();
  const router = useRouter();
  const { colors } = usePreviewTheme();
  const { workspace, status } = useWorkspace();
  const project = workspace.projects.find((item) => item.id === id);
  const customer = workspace.customers.find((item) => item.id === project?.customerId);
  const photos = photoRecords(workspace, id);
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [menu, setMenu] = useState(false);
  const section: Section =
    routeSection === 'photos' || routeSection === 'timeline' ? routeSection : 'overview';
  const secondary =
    routeSection === 'report' ||
    routeSection === 'customer' ||
    routeSection === 'notes' ||
    routeSection === 'photo';
  const photo = photos.find((item) => item.id === photoId);
  const scheduled = project?.scheduledAt;
  const activity = workspace.activity.filter((item) => item.projectId === id);

  function go(
    sectionName: Section | 'report' | 'customer' | 'notes' | 'photo',
    extra?: { photo?: string; note?: string },
  ) {
    const opensPanel =
      sectionName === 'report' ||
      sectionName === 'customer' ||
      sectionName === 'notes' ||
      sectionName === 'photo';
    router.setParams({
      section: sectionName,
      photo: extra?.photo ?? '',
      note: extra?.note ?? '',
      returnSection: opensPanel ? section : '',
    });
  }

  function back() {
    if (
      secondary &&
      (returnSection === 'overview' || returnSection === 'photos' || returnSection === 'timeline')
    ) {
      go(returnSection);
      return;
    }
    if (router.canDismiss()) router.dismiss();
    else router.replace('/projects');
  }

  const openPhoto = (item: ProjectPhotoRecord, galleryFilter: GalleryFilter = 'all') =>
    router.push({
      pathname: '/project-media/[id]',
      params: { id, photo: item.id, filter: galleryFilter },
    });
  const edit = () =>
    router.navigate({ pathname: '/workday/[panel]', params: { panel: 'edit', projectId: id } });
  const capture = (value?: Category) => router.navigate(captureForProject(id, value));
  const openEvent = (event: Activity) => {
    if (event.kind === 'report') go('report');
    else if (event.photoIds?.length) {
      const record = photos.find((item) => event.photoIds?.includes(item.id));
      if (record) {
        openPhoto(record);
      }
    } else if (event.noteId) go('notes', { note: event.noteId });
  };
  const header =
    routeSection === 'report'
      ? 'Report preview'
      : routeSection === 'customer'
        ? 'Customer'
        : routeSection === 'notes'
          ? 'Notes'
          : routeSection === 'photo'
            ? 'Project photo'
            : (project?.title ?? 'Project');

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ShellHeader
        title={header}
        onBack={back}
        action={
          project && !secondary ? (
            <IconButton
              icon={Ellipsis}
              accessibilityLabel={menu ? 'Close project actions' : 'Project actions'}
              onPress={() => setMenu((value) => !value)}
            />
          ) : null
        }
      />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {!project ? (
            <EmptyState
              title="Project unavailable"
              action={{ label: 'Go to Projects', onPress: () => router.replace('/projects') }}
            />
          ) : routeSection === 'photo' ? (
            <EmptyState
              title={photo ? 'Project photo' : 'Photo unavailable'}
              action={
                photo
                  ? { label: 'Open photo viewer', onPress: () => openPhoto(photo) }
                  : { label: 'See project photos', onPress: () => go('photos') }
              }
            />
          ) : routeSection === 'report' ? (
            <>
              <Copy variant="heading">{project.title}</Copy>
              <Copy variant="control">
                {project.reportPrepared ? 'Sample report prepared' : 'No report prepared'}
              </Copy>
              <Copy tone={colors.textSecondary}>
                This preview shows report status. Report generation and sharing are not available
                yet.
              </Copy>
            </>
          ) : routeSection === 'customer' ? (
            <>
              <Copy variant="heading">{customer?.name ?? 'Customer unavailable'}</Copy>
              {!!customer?.company && <Copy>{customer.company}</Copy>}
              {customer?.archived && <StatusBadge status="archived" appearance="inline" />}
              {!!customer?.phone && <Copy tone={colors.textSecondary}>{customer.phone}</Copy>}
              {!!customer?.email && <Copy tone={colors.textSecondary}>{customer.email}</Copy>}
              {!!customer?.address && <Copy tone={colors.textSecondary}>{customer.address}</Copy>}
            </>
          ) : routeSection === 'notes' ? (
            <Notes projectId={id} {...(noteId ? { selectedNote: noteId } : {})} />
          ) : (
            <>
              <Sheet title="Project actions" open={menu} close={() => setMenu(false)}>
                <ListItem
                  title="Edit project"
                  onPress={() => {
                    setMenu(false);
                    edit();
                  }}
                />
                {statusOptions(project).map((option) =>
                  option.confirmation ? (
                    <ConfirmationDialog
                      key={option.status}
                      title={`${option.label}?`}
                      message={option.confirmation}
                      confirmLabel={option.label}
                      onConfirm={() => {
                        status(id, option.status);
                        setMenu(false);
                      }}
                    >
                      {(open) => <ListItem title={option.label} onPress={open} />}
                    </ConfirmationDialog>
                  ) : (
                    <ListItem
                      key={option.status}
                      title={option.label}
                      onPress={() => {
                        status(id, option.status);
                        setMenu(false);
                      }}
                    />
                  ),
                )}
              </Sheet>
              {section !== 'photos' && (
                <View style={styles.identity}>
                  <StatusBadge
                    status={project.status === 'active' ? 'inProgress' : project.status}
                    appearance="inline"
                  />
                  {!!project.address && (
                    <Copy variant="caption" tone={colors.textSecondary}>
                      {project.address}
                    </Copy>
                  )}
                  {project.status === 'scheduled' && scheduled !== undefined && (
                    <Copy variant="caption" tone={colors.textSecondary}>
                      {dateAndTime(scheduled, new Date())}
                    </Copy>
                  )}
                </View>
              )}
              {project.status !== 'archived' && photos.length > 0 && section === 'overview' && (
                <Button label="Add photos" leadingIcon={Camera} onPress={() => capture()} />
              )}
              <PhotoTabs label="Project section" options={sections} value={section} onChange={go} />
              {section === 'overview' ? (
                <>
                  {photos.length ? (
                    <View style={styles.section}>
                      <SectionHeader
                        title="Recent photos"
                        action={{ label: 'See photos', onPress: () => go('photos') }}
                      />
                      <PhotoGrid records={photos.slice(0, 3)} onOpen={openPhoto} />
                    </View>
                  ) : (
                    <EmptyState
                      title="Document your work"
                      description="Start with a photo of the original condition."
                      {...(project.status !== 'archived'
                        ? {
                            action: {
                              label: 'Capture before photos',
                              onPress: () => capture('before'),
                            },
                          }
                        : {})}
                    />
                  )}
                  <Divider />
                  <View style={styles.section}>
                    <SectionHeader
                      title="Project details"
                      action={{
                        label:
                          !project.address || !project.customerId ? 'Add details' : 'Edit details',
                        onPress: edit,
                      }}
                    />
                    {customer && (
                      <ListItem
                        title={customer.name}
                        detail={[
                          customer.company,
                          customer.archived ? 'Archived customer' : 'Customer',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                        onPress={() => go('customer')}
                      />
                    )}
                    {!!project.description && <Copy>{project.description}</Copy>}
                    {scheduled !== undefined && project.status !== 'scheduled' && (
                      <Copy variant="caption" tone={colors.textSecondary}>
                        Scheduled {dateAndTime(scheduled, new Date())}
                      </Copy>
                    )}
                    <Copy variant="caption" tone={colors.textSecondary}>
                      Created {formatDate(project.createdAt)} · Ref {project.id}
                    </Copy>
                  </View>
                  <Divider />
                  <Notes projectId={id} />
                  <Divider />
                  <ListItem
                    title="Reports"
                    detail={
                      project.reportPrepared ? 'Sample report prepared' : 'No report prepared'
                    }
                    onPress={() => go('report')}
                  />
                </>
              ) : section === 'photos' ? (
                <ProjectGallery
                  key={id}
                  id={id}
                  photos={photos}
                  filter={filter}
                  setFilter={setFilter}
                  openPhoto={(item) => openPhoto(item, filter)}
                  capture={project.status !== 'archived' ? capture : undefined}
                  compare={(options) =>
                    router.push({
                      pathname: '/project-media/[id]',
                      params: {
                        id,
                        view: 'compare',
                        ...(options?.before ? { before: options.before } : {}),
                        ...(options?.after ? { after: options.after } : {}),
                        ...(options?.comparison ? { comparison: options.comparison } : {}),
                      },
                    })
                  }
                />
              ) : activity.length ? (
                <ActivityList workspace={workspace} events={activity} onOpen={openEvent} />
              ) : (
                <EmptyState title="No activity yet" />
              )}
            </>
          )}
        </ScrollView>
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
    gap: spacing.md,
  },
  identity: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.sm,
    rowGap: spacing.xs,
  },
  section: { gap: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
