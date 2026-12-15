import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { ChevronLeft, ChevronRight, Ellipsis, X, ZoomIn, ZoomOut } from 'lucide-react-native';
import { dark, spacing } from '@jobsnap/design-tokens';
import { IconButton, Button } from '../ui/actions';
import { ConfirmationDialog } from '../ui/confirmation';
import { EmptyState } from '../ui/feedback';
import { TextInput } from '../ui/forms';
import { Copy } from '../ui/primitives';
import { Sheet } from '../ui/sheet';
import { type ProjectPhotoRecord } from './model';
import { photoCategories } from './photo-data';
import { PhotoTabs } from './photo-controls';
import { ProjectPhoto } from './photos';
import { useWorkspace } from './store';

const timestamp = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function pinchDistance(event: GestureResponderEvent) {
  const [first, second] = event.nativeEvent.touches;
  return first && second ? Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY) : 0;
}

export function PhotoViewer({
  projectId,
  records,
  photoId,
  filter,
  back,
}: {
  projectId: string;
  records: ProjectPhotoRecord[];
  photoId?: string | undefined;
  filter?: string | undefined;
  back: () => void;
}) {
  const [collection] = useState(() =>
    records
      .filter(
        (record) =>
          !filter || filter === 'all' || record.category === filter || record.id === photoId,
      )
      .map((record) => record.id),
  );
  const [current, setCurrent] = useState(photoId);
  const [zoom, setZoom] = useState(1);
  const [edit, setEdit] = useState(false);
  const [caption, setCaption] = useState('');
  const touch = useRef({ x: 0, y: 0, distance: 0, scale: 1 });
  const { updatePhotos } = useWorkspace();
  const photos = collection.flatMap((id) => records.filter((record) => record.id === id));
  const index = photos.findIndex((record) => record.id === current);
  const photo = photos[index];
  function step(delta: number) {
    const next = photos[index + delta];
    if (next) {
      setCurrent(next.id);
      setZoom(1);
    }
  }
  return (
    <>
      <View style={styles.bar}>
        <IconButton icon={X} accessibilityLabel="Close photo viewer" onPress={back} />
        <Copy variant="control" accessibilityLiveRegion="polite">
          {photo ? `${index + 1} of ${photos.length}` : 'Project photos'}
        </Copy>
        {photo ? (
          <IconButton
            icon={Ellipsis}
            accessibilityLabel="Photo actions"
            onPress={() => {
              setCaption(photo.caption);
              setEdit(true);
            }}
          />
        ) : (
          <View style={{ width: 48 }} />
        )}
      </View>
      {photo ? (
        <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
          <View
            testID="photo-gesture-area"
            style={styles.imageFrame}
            onStartShouldSetResponder={() => true}
            onResponderGrant={(event) => {
              touch.current = {
                x: event.nativeEvent.pageX,
                y: event.nativeEvent.pageY,
                distance: pinchDistance(event),
                scale: zoom,
              };
            }}
            onResponderMove={(event) => {
              const separation = pinchDistance(event);
              if (!separation) return;
              if (!touch.current.distance) {
                touch.current.distance = separation;
                touch.current.scale = zoom;
              }
              setZoom(
                Math.min(
                  3,
                  Math.max(1, (touch.current.scale * separation) / touch.current.distance),
                ),
              );
            }}
            onResponderRelease={(event) => {
              const dx = event.nativeEvent.pageX - touch.current.x;
              const dy = event.nativeEvent.pageY - touch.current.y;
              if (!touch.current.distance && Math.abs(dx) > Math.max(40, Math.abs(dy)))
                step(dx < 0 ? 1 : -1);
            }}
          >
            <ProjectPhoto
              record={photo}
              fit="contain"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: dark.background, transform: [{ scale: zoom }] },
              ]}
            />
          </View>
          <View style={styles.bar}>
            <IconButton
              icon={ChevronLeft}
              accessibilityLabel="Previous photo"
              disabled={index <= 0}
              onPress={() => step(-1)}
            />
            <IconButton
              icon={ZoomOut}
              accessibilityLabel="Zoom out"
              disabled={zoom <= 1}
              onPress={() => setZoom(Math.max(1, zoom - 0.5))}
            />
            <IconButton
              icon={ZoomIn}
              accessibilityLabel="Zoom in"
              disabled={zoom >= 3}
              onPress={() => setZoom(Math.min(3, zoom + 0.5))}
            />
            <IconButton
              icon={ChevronRight}
              accessibilityLabel="Next photo"
              disabled={index >= photos.length - 1}
              onPress={() => step(1)}
            />
          </View>
          <View style={styles.details}>
            <Copy variant="control">
              {photoCategories.find((item) => item.value === photo.category)?.label} ·{' '}
              {timestamp.format(photo.at)}
            </Copy>
            {!!photo.caption && <Copy>{photo.caption}</Copy>}
          </View>
          <Sheet title="Photo actions" open={edit} close={() => setEdit(false)}>
            <PhotoTabs
              label="Photo category"
              options={photoCategories}
              value={photo.category}
              onChange={(category) => updatePhotos(projectId, [photo.id], { category })}
            />
            <TextInput
              label="Caption (optional)"
              value={caption}
              maxLength={280}
              onChangeText={setCaption}
            />
            <Button
              label="Save caption"
              onPress={() => {
                updatePhotos(projectId, [photo.id], { caption });
                setEdit(false);
              }}
            />
            <ConfirmationDialog
              title="Delete this photo?"
              message="Comparisons using this photo will also be removed."
              confirmLabel="Delete photo"
              destructive
              onConfirm={() => {
                updatePhotos(projectId, [photo.id], null);
                setEdit(false);
                const next = photos[index + 1] ?? photos[index - 1];
                if (next) {
                  setCurrent(next.id);
                  setZoom(1);
                } else back();
              }}
            >
              {(open) => <Button label="Delete photo" variant="destructive" onPress={open} />}
            </ConfirmationDialog>
          </Sheet>
        </ScrollView>
      ) : (
        <EmptyState
          title="Photo unavailable"
          action={{ label: 'Back to project', onPress: back }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, width: '100%', maxWidth: 900, alignSelf: 'center' },
  bar: {
    flexDirection: 'row',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  imageFrame: { flex: 1, minHeight: 240, overflow: 'hidden' },
  details: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.xs },
});
