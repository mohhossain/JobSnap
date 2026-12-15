import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDown, ImagePlus, RotateCcw, X, Zap, ZapOff } from 'lucide-react-native';
import { dark, radii, sizing, spacing } from '@jobsnap/design-tokens';
import { PreviewThemeContext, usePreviewTheme } from '../design/theme';
import { captureDismissal, homeHref } from '../navigation/config';
import { Button, IconButton } from '../ui/actions';
import { SearchInput, TextInput } from '../ui/forms';
import { ListItem } from '../ui/layout';
import { Copy, Glyph, touchSize } from '../ui/primitives';
import { Sheet } from '../ui/sheet';
import { blankDraft, listProjects, type Category, type PhotoAsset } from '../workday/model';
import {
  captureContext,
  capturePhoto,
  editCapture,
  photoCategories,
  sampleAssets,
} from '../workday/photo-data';
import { PhotoSegments } from '../workday/photo-controls';
import { CaptureReview } from '../workday/capture-review';
import { photoDescription, ProjectPhoto } from '../workday/photos';
import { useWorkspace } from '../workday/store';

type Overlay = 'projects' | 'import' | 'exit' | 'new' | 'switch';
type FlashMode = 'Off' | 'Auto' | 'On';
const nextFlash: Record<FlashMode, FlashMode> = { Off: 'Auto', Auto: 'On', On: 'Off' };

export default function Capture() {
  const theme = usePreviewTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const params = useLocalSearchParams<{ projectId?: string; category?: string }>();
  const store = useWorkspace();
  const { workspace, capture } = store;
  const [initial] = useState(() => captureContext(workspace, params.projectId, params.category));
  const [projectId, setProjectId] = useState(initial.projectId);
  const [category, setCategory] = useState<Category>(initial.category);
  const [overlay, setOverlay] = useState<Overlay>();
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [flash, setFlash] = useState<FlashMode>('Off');
  const [front, setFront] = useState(false);
  const [review, setReview] = useState(false);
  const pendingNavigation = useRef<(() => void) | null>(null);
  const creating = useRef(false);
  const records = capture?.records ?? [];
  const latest = records.at(-1);
  const colors = review && latest ? theme.colors : dark;
  const project = workspace.projects.find(
    (item) => item.id === projectId && item.status !== 'archived',
  );
  const projects = listProjects(workspace, 'all', query, 'updated').filter(
    (item) => item.status !== 'archived',
  );
  const asset =
    sampleAssets[((capture?.sequence ?? 0) + (front ? 1 : 0)) % sampleAssets.length] ?? 'deck';
  const canSave = Boolean(project && records.length);

  function dismiss() {
    if (captureDismissal(router.canDismiss()) === 'dismiss') router.dismiss();
    else router.replace(homeHref);
  }
  function exit() {
    if (records.length) setOverlay('exit');
    else {
      store.finishCapture(false);
      dismiss();
    }
  }
  usePreventRemove(records.length > 0, ({ data }) => {
    pendingNavigation.current = () => navigation.dispatch(data.action);
    setOverlay('exit');
  });
  useEffect(() => {
    if (records.length === 0 && pendingNavigation.current) {
      const proceed = pendingNavigation.current;
      pendingNavigation.current = null;
      proceed();
    }
  }, [records.length]);

  function finish(save: boolean) {
    if (save && !canSave) return;
    pendingNavigation.current ??= dismiss;
    store.finishCapture(save);
    setOverlay(undefined);
  }

  function addPhoto(source: PhotoAsset) {
    if (!project) {
      setOverlay('projects');
      return;
    }
    store.startCapture();
    const at = Date.now();
    store.editCapture((session) => capturePhoto(session, project.id, category, source, at));
  }
  function switchProject(save: boolean) {
    if (save && !canSave) return;
    store.finishCapture(save);
    setOverlay('projects');
  }
  function cancelOverlay() {
    pendingNavigation.current = null;
    setOverlay(undefined);
  }

  return (
    <PreviewThemeContext.Provider value={{ ...theme, colors }}>
      <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
        {focused && <StatusBar style={colors.background === dark.background ? 'light' : 'dark'} />}
        {review && latest ? (
          <CaptureReview
            photos={records}
            canSave={canSave}
            close={exit}
            camera={() => setReview(false)}
            save={() => finish(true)}
            edit={(ids, changes) =>
              store.editCapture((session) => editCapture(session, ids, changes))
            }
          />
        ) : (
          <>
            <View style={styles.header}>
              <IconButton
                icon={X}
                accessibilityLabel="Close capture"
                variant="quiet"
                onPress={exit}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={project ? `Change project: ${project.title}` : 'Choose project'}
                onPress={() => setOverlay(records.length ? 'switch' : 'projects')}
                style={styles.project}
              >
                <Copy variant="control" numberOfLines={2} style={styles.projectLabel}>
                  {project?.title ?? 'Choose project'}
                </Copy>
                <Glyph icon={ChevronDown} color={colors.textSecondary} />
              </Pressable>
              <IconButton
                icon={flash === 'Off' ? ZapOff : Zap}
                variant="quiet"
                accessibilityLabel={`Flash ${flash}. Change flash mode`}
                onPress={() => setFlash(nextFlash[flash])}
              />
            </View>
            <ScrollView style={styles.screen} contentContainerStyle={styles.camera} bounces={false}>
              <View style={styles.finder}>
                <ProjectPhoto asset={asset} decorative style={StyleSheet.absoluteFill} />
                <Copy variant="caption" tone={dark.text} style={styles.simulated}>
                  Simulated camera
                </Copy>
                {flash !== 'Off' && (
                  <Copy variant="caption" tone={dark.text} style={styles.flash}>
                    Flash {flash.toLowerCase()}
                  </Copy>
                )}
              </View>
              <View style={styles.cameraTools}>
                <PhotoSegments
                  label="Capture category"
                  options={photoCategories}
                  value={category}
                  onChange={setCategory}
                />
                <View style={styles.controls}>
                  <View style={styles.side}>
                    <IconButton
                      icon={ImagePlus}
                      variant="quiet"
                      accessibilityLabel="Import demonstration photos"
                      onPress={() => setOverlay(project ? 'import' : 'projects')}
                    />
                    {latest && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Review ${records.length} captured ${records.length === 1 ? 'photo' : 'photos'}`}
                        onPress={() => setReview(true)}
                        style={styles.latest}
                      >
                        <ProjectPhoto record={latest} decorative style={styles.latestImage} />
                        <Copy variant="caption" tone={dark.text} style={styles.count}>
                          {records.length}
                        </Copy>
                      </Pressable>
                    )}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Take photo"
                    onPress={() => addPhoto(asset)}
                    style={({ pressed }) => [
                      styles.shutter,
                      { borderColor: colors.text, opacity: pressed ? 0.65 : 1 },
                    ]}
                  >
                    <View style={[styles.shutterCenter, { backgroundColor: colors.text }]} />
                  </Pressable>
                  <View style={[styles.side, styles.right]}>
                    <IconButton
                      icon={RotateCcw}
                      variant="quiet"
                      accessibilityLabel={`${front ? 'Front' : 'Rear'} view. Switch camera facing`}
                      onPress={() => setFront(!front)}
                    />
                  </View>
                  <View accessibilityLiveRegion="polite" style={styles.live}>
                    <Copy>{records.length ? `${records.length} photos captured` : ''}</Copy>
                  </View>
                </View>
              </View>
            </ScrollView>
          </>
        )}
        <Sheet title="Choose project" open={overlay === 'projects'} close={cancelOverlay}>
          <SearchInput
            label="Search eligible projects"
            placeholder="Project or customer"
            value={query}
            onChangeText={setQuery}
            onClear={() => setQuery('')}
          />
          {projects.map((item) => (
            <ListItem
              key={item.id}
              title={item.title}
              {...(item.address ? { detail: item.address } : {})}
              onPress={() => {
                setProjectId(item.id);
                setOverlay(undefined);
              }}
            />
          ))}
          {!projects.length && <Copy tone={dark.textSecondary}>No matching projects</Copy>}
          <Button
            label="New job"
            variant="outline"
            onPress={() => {
              creating.current = false;
              setOverlay('new');
            }}
          />
        </Sheet>
        <Sheet title="New job" open={overlay === 'new'} close={cancelOverlay}>
          <TextInput
            label="Project name"
            maxLength={120}
            value={newName}
            onChangeText={setNewName}
          />
          <Button
            label="Create and select job"
            disabled={!newName.trim()}
            onPress={() => {
              if (creating.current || !newName.trim()) return;
              creating.current = true;
              setProjectId(store.save({ ...blankDraft, title: newName }));
              setNewName('');
              setOverlay(undefined);
            }}
          />
        </Sheet>
        <Sheet title="Import sample photos" open={overlay === 'import'} close={cancelOverlay}>
          {sampleAssets.map((item) => (
            <ListItem
              key={item}
              title={photoDescription(item)}
              onPress={() => {
                addPhoto(item);
                setOverlay(undefined);
              }}
            />
          ))}
        </Sheet>
        <Sheet title="Change project" open={overlay === 'switch'} close={cancelOverlay}>
          <Copy tone={colors.textSecondary}>
            Save or discard the photos for {project?.title ?? 'this project'} before switching.
          </Copy>
          <Button
            label="Save and choose project"
            disabled={!canSave}
            onPress={() => switchProject(true)}
          />
          <Button
            label="Discard and choose project"
            variant="destructive"
            onPress={() => switchProject(false)}
          />
          <Button label="Continue session" variant="quiet" onPress={cancelOverlay} />
        </Sheet>
        <Sheet title="Unsaved photos" open={overlay === 'exit'} close={cancelOverlay}>
          <Button label="Continue session" variant="outline" onPress={cancelOverlay} />
          <Button label="Save and close" disabled={!canSave} onPress={() => finish(true)} />
          <Button label="Discard photos" variant="destructive" onPress={() => finish(false)} />
        </Sheet>
      </SafeAreaView>
    </PreviewThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  camera: { flexGrow: 1, width: '100%', maxWidth: 680, alignSelf: 'center' },
  header: {
    minHeight: sizing.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  project: {
    ...touchSize,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
  projectLabel: { flexShrink: 1, textAlign: 'center' },
  finder: { flex: 1, minHeight: 210, overflow: 'hidden', backgroundColor: dark.background },
  simulated: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    borderRadius: radii.button,
    backgroundColor: dark.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  flash: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    backgroundColor: dark.background,
    padding: spacing.xs,
  },
  cameraTools: { paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, gap: spacing.sm },
  controls: { flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  right: { justifyContent: 'flex-end' },
  shutter: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterCenter: { width: 54, height: 54, borderRadius: 27 },
  latest: { ...touchSize, width: 50, height: 50 },
  latestImage: { width: '100%', height: '100%', borderRadius: radii.button },
  count: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    minWidth: 20,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    backgroundColor: dark.background,
    borderRadius: radii.button,
    paddingHorizontal: spacing.xs,
  },
  live: { position: 'absolute', width: 1, height: 1, overflow: 'hidden' },
});
