import { useRef, useState, type ComponentRef } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  PencilLine,
  Trash2,
  X,
} from 'lucide-react-native';
import { dark, radii, sizing, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { Button, IconButton } from '../ui/actions';
import { ConfirmationDialog } from '../ui/confirmation';
import { TextInput } from '../ui/forms';
import { Copy } from '../ui/primitives';
import { type Category, type ProjectPhotoRecord } from './model';
import { PhotoCheck, PhotoSegments } from './photo-controls';
import { photoCategories } from './photo-data';
import { photoDescription, ProjectPhoto } from './photos';

type Props = {
  photos: ProjectPhotoRecord[];
  canSave: boolean;
  close: () => void;
  camera: () => void;
  save: () => void;
  edit: (ids: string[], changes: { category?: Category; caption?: string } | null) => void;
};

export function CaptureReview({ photos, canSave, close, camera, save, edit }: Props) {
  const { colors } = usePreviewTheme();
  const [current, setCurrent] = useState(photos.at(-1)?.id);
  const [selection, setSelection] = useState<string[]>();
  const [captionOpen, setCaptionOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [thumbnailStride, setThumbnailStride] = useState(62);
  const thumbs = useRef<ComponentRef<typeof ScrollView>>(null);
  const swipe = useRef({ x: 0, y: 0 });
  const index = Math.max(
    0,
    photos.findIndex((photo) => photo.id === current),
  );
  const photo = photos[index];
  if (!photo) return null;
  const photoId = photo.id;
  const selected = photos.filter((item) => selection?.includes(item.id));
  const selectionCategory = selected[0]?.category;
  const category = selection
    ? selected.every((item) => item.category === selectionCategory)
      ? selectionCategory
      : undefined
    : photo.category;

  function preview(index: number) {
    const next = photos[index];
    if (!next) return;
    setCurrent(next.id);
    if (captionOpen) setCaption(next.caption);
    thumbs.current?.scrollTo({ x: Math.max(0, (index - 1) * thumbnailStride), animated: false });
  }

  function remove() {
    const ids = selection ? selected.map((item) => item.id) : [photoId];
    if (!ids.length) return;
    const remaining = photos.filter((item) => !ids.includes(item.id));
    setCurrent(remaining[Math.min(index, remaining.length - 1)]?.id);
    setCaptionOpen(false);
    setSelection(undefined);
    edit(ids, null);
    if (!remaining.length) camera();
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <IconButton icon={X} accessibilityLabel="Close capture" variant="quiet" onPress={close} />
        <Copy variant="heading" accessibilityRole="header" style={styles.title}>
          Review photos
        </Copy>
        <IconButton
          icon={selection ? Check : ListChecks}
          variant={selection ? 'secondary' : 'quiet'}
          accessibilityLabel={selection ? 'Done selecting' : 'Select multiple photos'}
          onPress={() => {
            Keyboard.dismiss();
            setCaptionOpen(false);
            setSelection(selection ? undefined : []);
          }}
        />
      </View>
      <ScrollView
        style={styles.flex}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.content}
      >
        <View
          testID="capture-review-stage"
          style={styles.stage}
          onStartShouldSetResponder={() => true}
          onResponderGrant={({ nativeEvent }) => {
            swipe.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
          }}
          onResponderRelease={({ nativeEvent }) => {
            const dx = nativeEvent.pageX - swipe.current.x;
            const dy = nativeEvent.pageY - swipe.current.y;
            if (Math.abs(dx) > Math.max(42, Math.abs(dy))) preview(index + (dx < 0 ? 1 : -1));
          }}
        >
          <ProjectPhoto
            record={photo}
            fit="contain"
            style={[StyleSheet.absoluteFill, styles.stageImage]}
          />
        </View>
        <View style={styles.pager}>
          <IconButton
            icon={ChevronLeft}
            accessibilityLabel="Previous capture"
            variant="quiet"
            disabled={index === 0}
            onPress={() => preview(index - 1)}
          />
          <Copy variant="control" accessibilityLiveRegion="polite">
            {index + 1} of {photos.length}
          </Copy>
          <IconButton
            icon={ChevronRight}
            accessibilityLabel="Next capture"
            variant="quiet"
            disabled={index === photos.length - 1}
            onPress={() => preview(index + 1)}
          />
        </View>
        <ScrollView
          ref={thumbs}
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          style={styles.strip}
          contentContainerStyle={styles.thumbs}
        >
          {photos.map((item, i) => {
            const active = item.id === photo.id;
            const checked = selection?.includes(item.id) ?? false;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${selection ? 'Select' : 'Preview'} capture ${i + 1}: ${photoDescription(item.asset)}${active ? ', current preview' : ''}`}
                accessibilityState={{ selected: selection ? checked : active }}
                {...(i === 0
                  ? {
                      onLayout: (event) =>
                        setThumbnailStride(event.nativeEvent.layout.width + spacing.xs),
                    }
                  : {})}
                onPress={() =>
                  selection
                    ? setSelection(
                        checked
                          ? selection.filter((id) => id !== item.id)
                          : [...selection, item.id],
                      )
                    : preview(i)
                }
                style={[styles.thumb, { borderColor: active ? colors.link : 'transparent' }]}
              >
                <ProjectPhoto record={item} decorative style={styles.thumbImage} />
                {selection && <PhotoCheck checked={checked} />}
              </Pressable>
            );
          })}
        </ScrollView>
      </ScrollView>
      <View style={[styles.footer, { backgroundColor: colors.background }]}>
        <View style={styles.actions}>
          {selection ? (
            <>
              <Copy variant="control" accessibilityLiveRegion="polite" style={styles.flex}>
                {selected.length} selected
              </Copy>
              <IconButton
                icon={ListChecks}
                variant="quiet"
                accessibilityLabel={
                  selected.length === photos.length
                    ? 'Clear capture selection'
                    : 'Select all captures'
                }
                onPress={() =>
                  setSelection(
                    selected.length === photos.length ? [] : photos.map((item) => item.id),
                  )
                }
              />
            </>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={photo.caption ? 'Edit caption' : 'Add caption'}
              accessibilityState={{ expanded: captionOpen }}
              onPress={() => {
                if (!captionOpen) setCaption(photo.caption);
                setCaptionOpen(!captionOpen);
              }}
              style={styles.captionAction}
            >
              <PencilLine size={17} color={colors.textSecondary} aria-hidden />
              <Copy
                variant="control"
                tone={colors.textSecondary}
                numberOfLines={1}
                style={styles.flex}
              >
                {photo.caption || 'Add caption'}
              </Copy>
            </Pressable>
          )}
          <ConfirmationDialog
            title={
              selection
                ? `Remove ${selected.length} selected ${selected.length === 1 ? 'photo' : 'photos'}?`
                : 'Remove this capture?'
            }
            message={
              selection
                ? 'Only the selected captures will be removed from this session.'
                : 'This capture will be removed from this session.'
            }
            confirmLabel="Remove"
            destructive
            onConfirm={remove}
          >
            {(open) => (
              <IconButton
                icon={Trash2}
                variant="dangerQuiet"
                accessibilityLabel={selection ? 'Remove selected captures' : 'Remove this capture'}
                disabled={!!selection && !selected.length}
                onPress={open}
              />
            )}
          </ConfirmationDialog>
        </View>
        {captionOpen && (
          <View style={styles.captionEditor}>
            <View style={styles.flex}>
              <TextInput
                label="Caption"
                compact
                autoFocus
                returnKeyType="done"
                maxLength={280}
                value={caption}
                onChangeText={(text) => {
                  setCaption(text);
                  edit([photo.id], { caption: text });
                }}
                onSubmitEditing={() => setCaptionOpen(false)}
              />
            </View>
            <IconButton
              icon={Check}
              accessibilityLabel="Done editing caption"
              variant="quiet"
              onPress={() => setCaptionOpen(false)}
            />
          </View>
        )}
        <Copy variant="caption" tone={colors.textSecondary}>
          {selection ? `Category for ${selected.length} selected` : 'Category for this photo'}
        </Copy>
        <PhotoSegments
          label={selection ? 'Category for selected captures' : 'Capture category'}
          options={photoCategories}
          value={category}
          disabled={!!selection && !selected.length}
          onChange={(value) =>
            edit(selection ? selected.map((item) => item.id) : [photo.id], { category: value })
          }
        />
        <View style={styles.saveRow}>
          <IconButton
            icon={Camera}
            accessibilityLabel="Return to camera"
            variant="quiet"
            onPress={camera}
          />
          <View style={styles.flex}>
            <Button
              label={`Save ${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}`}
              disabled={!canSave}
              onPress={save}
            />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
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
  title: { flex: 1, textAlign: 'center' },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  stage: {
    flexGrow: 1,
    minHeight: 160,
    width: '100%',
    backgroundColor: dark.background,
    borderRadius: radii.button,
    overflow: 'hidden',
  },
  stageImage: { backgroundColor: dark.background },
  pager: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  strip: { flexGrow: 0 },
  thumbs: { gap: spacing.xs },
  thumb: { width: 58, height: 58, borderWidth: 2, padding: 2, borderRadius: radii.button },
  thumbImage: { width: '100%', height: '100%', borderRadius: 4 },
  actions: {
    minHeight: sizing.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  captionAction: {
    flex: 1,
    minHeight: sizing.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  captionEditor: { flexDirection: 'row', alignItems: 'flex-end' },
  footer: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  saveRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
