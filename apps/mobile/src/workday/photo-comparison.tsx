import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused, usePreventRemove } from 'expo-router';
import {
  ChevronDown,
  ChevronLeft,
  ImagePlus,
  Maximize,
  Minimize,
  Minus,
  MoveHorizontal,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { dark, radii, sizing, spacing } from '@jobsnap/design-tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PreviewThemeContext, usePreviewTheme } from '../design/theme';
import { Button, IconButton } from '../ui/actions';
import { ConfirmationDialog } from '../ui/confirmation';
import { EmptyState } from '../ui/feedback';
import { Copy, Glyph } from '../ui/primitives';
import { Sheet } from '../ui/sheet';
import { PhotoGrid } from './gallery';
import type { Category, Project, ProjectPhotoRecord } from './model';
import { comparisonPhotos } from './photo-data';
import { PhotoSegments } from './photo-controls';
import { comparisonCanvas, dividerCoordinates, type ComparisonMode } from './comparison-layout';
import { syntheticAfter, syntheticBefore } from './photo-polish-fixture';
import { photoAspectRatio, ProjectPhoto } from './photos';
import { useWorkspace } from './store';

const modes = [
  { value: 'side', label: 'Split' },
  { value: 'slider', label: 'Slider' },
] as const;
type Side = 'before' | 'after';
const handleSize = 34;
const sideGap = 2;

function ComparisonImages({
  before,
  after,
  mode,
  position,
  adjust,
  maxWidth,
  maxHeight,
}: {
  before: ProjectPhotoRecord;
  after: ProjectPhotoRecord;
  mode: ComparisonMode;
  position: number;
  adjust: (value: number) => void;
  maxWidth: number;
  maxHeight: number;
}) {
  const canvas = comparisonCanvas(
    mode,
    maxWidth,
    maxHeight,
    photoAspectRatio(before.asset),
    photoAspectRatio(after.asset),
    sideGap,
  );
  const divider = dividerCoordinates(canvas.width, position, handleSize);
  const dragOrigin = useRef(0);
  return (
    <View
      testID="comparison-stage"
      style={[styles.stage, { width: canvas.width, height: canvas.height }]}
    >
      {mode === 'side' ? (
        <View style={styles.sideBySide}>
          <ProjectPhoto
            record={before}
            fit="contain"
            style={[styles.image, { width: canvas.beforeWidth }]}
          />
          <ProjectPhoto
            record={after}
            fit="contain"
            style={[styles.image, { width: canvas.afterWidth }]}
          />
        </View>
      ) : (
        <>
          <ProjectPhoto
            record={after}
            fit="contain"
            style={[styles.image, StyleSheet.absoluteFill]}
          />
          {divider.edge > 0 && (
            <View pointerEvents="none" style={[styles.clip, { width: divider.edge }]}>
              <ProjectPhoto
                record={before}
                fit="contain"
                style={[styles.image, { width: canvas.width }]}
              />
            </View>
          )}
          <View
            testID="comparison-drag-area"
            onStartShouldSetResponder={() => true}
            onResponderGrant={({ nativeEvent }) => {
              dragOrigin.current = nativeEvent.pageX - nativeEvent.locationX;
              if (canvas.width > 0) adjust((100 * nativeEvent.locationX) / canvas.width);
            }}
            onResponderMove={({ nativeEvent }) => {
              if (canvas.width > 0)
                adjust((100 * (nativeEvent.pageX - dragOrigin.current)) / canvas.width);
            }}
            style={StyleSheet.absoluteFill}
          >
            <View
              testID="comparison-divider"
              pointerEvents="none"
              style={[styles.divider, { left: divider.line }]}
            />
            <View
              testID="comparison-handle"
              pointerEvents="none"
              style={[styles.handle, { left: divider.handleCenter }]}
            >
              <Glyph icon={MoveHorizontal} color={dark.text} />
            </View>
          </View>
        </>
      )}
      <View pointerEvents="none" style={styles.labels}>
        <Copy variant="caption" tone={dark.text} style={styles.imageLabel}>
          Before
        </Copy>
        <Copy variant="caption" tone={dark.text} style={styles.imageLabel}>
          After
        </Copy>
      </View>
    </View>
  );
}

function PhotoSelector({
  side,
  record,
  onPress,
}: {
  side: Side;
  record?: ProjectPhotoRecord | undefined;
  onPress: () => void;
}) {
  const { colors } = usePreviewTheme();
  const label = side === 'before' ? 'Before' : 'After';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${record ? 'Replace' : 'Choose'} ${label}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.selector,
        { backgroundColor: pressed ? colors.selectedSurface : colors.surface },
      ]}
    >
      {record ? (
        <ProjectPhoto record={record} decorative style={styles.selectorImage} />
      ) : (
        <View style={styles.placeholder}>
          <Glyph icon={ImagePlus} color={colors.textSecondary} />
        </View>
      )}
      <View style={styles.selectorLabel}>
        <Copy variant="control">{label}</Copy>
        <Copy variant="caption" tone={colors.textSecondary} style={styles.selectorAction}>
          {record ? 'Replace' : 'Choose photo'}
        </Copy>
      </View>
      <ChevronDown size={16} color={colors.textSecondary} aria-hidden />
    </Pressable>
  );
}

export function PhotoComparisonScreen({
  project,
  records,
  beforeId,
  afterId,
  comparisonId,
  back,
  capture,
}: {
  project: Project;
  records: ProjectPhotoRecord[];
  beforeId?: string | undefined;
  afterId?: string | undefined;
  comparisonId?: string | undefined;
  back: () => void;
  capture: (category: Category) => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = usePreviewTheme();
  const focused = useIsFocused();
  const { workspace, saveComparison, removeComparison } = useWorkspace();
  const saved = workspace.comparisons.find(
    (item) => item.projectId === project.id && item.id === comparisonId,
  );
  const [before, setBefore] = useState(saved?.beforeId ?? beforeId);
  const [after, setAfter] = useState(saved?.afterId ?? afterId);
  const [picking, setPicking] = useState<Side>();
  const [mode, setMode] = useState<ComparisonMode>('slider');
  const [fullscreen, setFullscreen] = useState(false);
  const [position, setPosition] = useState(50);
  const submitting = useRef(false);
  const availableBefore = records.find(
    (record) => record.id === before && record.category === 'before',
  );
  const availableAfter = records.find(
    (record) => record.id === after && record.category === 'after',
  );
  const valid = comparisonPhotos(records, {
    id: saved?.id ?? '',
    projectId: project.id,
    beforeId: before ?? '',
    afterId: after ?? '',
  });
  const options = records.filter((record) => record.category === picking);
  const isExpanded = fullscreen && !!valid;
  const colors = isExpanded ? dark : theme.colors;
  const availableWidth = Math.max(1, width - insets.left - insets.right);
  const matchedDemo =
    availableBefore?.asset === syntheticBefore && availableAfter?.asset === syntheticAfter;
  const includesSynthetic =
    availableBefore?.asset === syntheticBefore ||
    availableBefore?.asset === syntheticAfter ||
    availableAfter?.asset === syntheticBefore ||
    availableAfter?.asset === syntheticAfter;
  const fixtureLabel = matchedDemo
    ? 'Synthetic demo · same scene'
    : includesSynthetic
      ? 'Includes synthetic test photos'
      : 'Demo photos may show different jobs.';

  usePreventRemove(isExpanded, () => setFullscreen(false));
  useEffect(() => {
    if (!isExpanded || Platform.OS !== 'web') return;
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') setFullscreen(false);
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [isExpanded]);
  const adjust = (value: number) => setPosition(Math.max(0, Math.min(100, Math.round(value))));
  const viewControls = (
    <View style={styles.viewControls}>
      <View style={styles.modeControl}>
        <PhotoSegments label="Comparison view" options={modes} value={mode} onChange={setMode} />
      </View>
      {mode === 'slider' && (
        <View style={styles.adjust}>
          <IconButton
            icon={Minus}
            accessibilityLabel="Less Before"
            variant="quiet"
            disabled={position === 0}
            onPress={() => adjust(position - 10)}
          />
          <Copy
            accessibilityLiveRegion="polite"
            accessibilityLabel={`${position}% Before`}
            variant="caption"
            style={styles.percent}
          >
            {position}%
          </Copy>
          <IconButton
            icon={Plus}
            accessibilityLabel="More Before"
            variant="quiet"
            disabled={position === 100}
            onPress={() => adjust(position + 10)}
          />
        </View>
      )}
    </View>
  );

  return (
    <PreviewThemeContext.Provider value={{ ...theme, colors }}>
      {isExpanded && focused && <StatusBar style="light" />}
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <IconButton
          icon={ChevronLeft}
          variant="quiet"
          accessibilityLabel="Back"
          onPress={isExpanded ? () => setFullscreen(false) : back}
        />
        <Copy variant="heading" accessibilityRole="header" style={styles.heading}>
          Before and after
        </Copy>
        {valid ? (
          <IconButton
            icon={isExpanded ? Minimize : Maximize}
            variant="quiet"
            accessibilityLabel={
              isExpanded ? 'Exit full-screen preview' : 'Open full-screen preview'
            }
            onPress={() => setFullscreen(!isExpanded)}
          />
        ) : (
          <View style={styles.headerSlot} />
        )}
      </View>
      {isExpanded && valid ? (
        <View style={[styles.expanded, { backgroundColor: colors.background }]}>
          <View style={styles.presentation}>
            <ComparisonImages
              {...valid}
              mode={mode}
              position={position}
              adjust={adjust}
              maxWidth={Math.min(availableWidth, 1000)}
              maxHeight={Math.max(96, height - insets.top - insets.bottom - 150)}
            />
          </View>
          <View style={styles.expandedControls}>
            {viewControls}
            <Copy variant="caption" tone={colors.textSecondary}>
              {fixtureLabel}
            </Copy>
          </View>
        </View>
      ) : (
        <>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={styles.flex}
            contentContainerStyle={styles.content}
          >
            {valid ? (
              <ComparisonImages
                {...valid}
                mode={mode}
                position={position}
                adjust={adjust}
                maxWidth={Math.max(1, Math.min(760, availableWidth) - spacing.md * 2)}
                maxHeight={Math.min(510, Math.max(120, height * 0.6))}
              />
            ) : (
              <View style={[styles.missing, { backgroundColor: colors.surface }]}>
                <Copy variant="heading">
                  {comparisonId && !saved ? 'Choose a new pair' : 'Choose two photos'}
                </Copy>
                <Copy tone={colors.textSecondary}>
                  Select a Before and an After photo from this project.
                </Copy>
              </View>
            )}
            {valid && viewControls}
            <View style={styles.selectors}>
              <PhotoSelector
                side="before"
                record={availableBefore}
                onPress={() => setPicking('before')}
              />
              <PhotoSelector
                side="after"
                record={availableAfter}
                onPress={() => setPicking('after')}
              />
            </View>
            <Copy variant="caption" tone={colors.textSecondary}>
              {fixtureLabel}
            </Copy>
            <View style={styles.footer}>
              {saved && (
                <ConfirmationDialog
                  title="Remove comparison?"
                  message="The original photos will stay in the gallery."
                  confirmLabel="Remove comparison"
                  destructive
                  onConfirm={() => {
                    removeComparison(project.id, saved.id);
                    back();
                  }}
                >
                  {(open) => (
                    <IconButton
                      icon={Trash2}
                      variant="dangerQuiet"
                      accessibilityLabel="Remove comparison"
                      onPress={open}
                    />
                  )}
                </ConfirmationDialog>
              )}
              <View style={styles.flex}>
                <Button
                  label={saved ? 'Save changes' : 'Save comparison'}
                  disabled={!valid}
                  onPress={() => {
                    if (!valid || submitting.current) return;
                    submitting.current = true;
                    saveComparison({
                      ...(saved ? { id: saved.id } : {}),
                      projectId: project.id,
                      beforeId: valid.before.id,
                      afterId: valid.after.id,
                    });
                    back();
                  }}
                />
              </View>
            </View>
          </ScrollView>
        </>
      )}
      <Sheet
        title={picking === 'after' ? 'Choose After photo' : 'Choose Before photo'}
        open={!!picking}
        close={() => setPicking(undefined)}
      >
        {options.length ? (
          <PhotoGrid
            records={options}
            onOpen={(item) => {
              if (picking === 'before') setBefore(item.id);
              else setAfter(item.id);
              setPosition(50);
              setPicking(undefined);
            }}
          />
        ) : (
          <EmptyState
            title={`No ${picking ?? 'matching'} photos`}
            {...(picking && project.status !== 'archived'
              ? {
                  action: {
                    label: `Capture ${picking} photo`,
                    onPress: () => {
                      setPicking(undefined);
                      capture(picking);
                    },
                  },
                }
              : {})}
          />
        )}
      </Sheet>
    </PreviewThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  header: {
    minHeight: sizing.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  heading: { flex: 1, textAlign: 'center' },
  headerSlot: { width: sizing.touchTarget },
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  expanded: { flex: 1 },
  presentation: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  expandedControls: { padding: spacing.md, width: '100%', maxWidth: 760, alignSelf: 'center' },
  stage: {
    alignSelf: 'center',
    backgroundColor: dark.background,
    borderRadius: radii.button,
    overflow: 'hidden',
  },
  sideBySide: { flex: 1, flexDirection: 'row', gap: sideGap },
  image: { height: '100%', backgroundColor: dark.background },
  labels: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  imageLabel: {
    backgroundColor: dark.background,
    borderRadius: radii.button,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  clip: { position: 'absolute', top: 0, bottom: 0, left: 0, overflow: 'hidden' },
  divider: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    borderLeftWidth: 1,
    borderLeftColor: dark.background,
    backgroundColor: dark.text,
  },
  handle: {
    position: 'absolute',
    top: '50%',
    width: handleSize,
    height: handleSize,
    marginLeft: -handleSize / 2,
    marginTop: -handleSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: dark.background,
    borderColor: dark.text,
    borderWidth: 1,
    borderRadius: handleSize / 2,
  },
  viewControls: {
    minHeight: sizing.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  modeControl: { flex: 1, minWidth: 0, maxWidth: 248 },
  adjust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  percent: { minWidth: 32, textAlign: 'center' },
  selectors: { flexDirection: 'row', gap: spacing.sm },
  selector: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xs,
    borderRadius: radii.button,
  },
  selectorImage: { width: 46, height: 46, borderRadius: spacing.xs },
  placeholder: { width: 46, height: 46, justifyContent: 'center', alignItems: 'center' },
  selectorLabel: { flex: 1, minWidth: 0 },
  selectorAction: { fontSize: 12, lineHeight: 16 },
  missing: {
    minHeight: 174,
    padding: spacing.lg,
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.button,
  },
  footer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
});
