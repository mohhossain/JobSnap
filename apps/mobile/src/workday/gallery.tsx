import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Camera, Columns2, ListChecks, Plus, Tags, Trash2, X } from 'lucide-react-native';
import { dark, radii, sizing, spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { Button, IconButton } from '../ui/actions';
import { ConfirmationDialog } from '../ui/confirmation';
import { ListItem } from '../ui/layout';
import { Copy } from '../ui/primitives';
import { Sheet } from '../ui/sheet';
import type { Category, ProjectPhotoRecord } from './model';
import { comparisonPhotos, photoCategories } from './photo-data';
import { PhotoCheck, PhotoSegments } from './photo-controls';
import { syntheticAfter, syntheticBefore } from './photo-polish-fixture';
import { photoDescription, ProjectPhoto } from './photos';
import { useWorkspace } from './store';

export type GalleryFilter = Category | 'all';
type CompareOptions = {
  before?: string | undefined;
  after?: string | undefined;
  comparison?: string;
};
const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' });
const previewDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const categories = [{ value: 'all', label: 'All' }, ...photoCategories] as const;

export function PhotoGrid({
  records,
  onOpen,
  selected,
}: {
  records: ProjectPhotoRecord[];
  onOpen: (photo: ProjectPhotoRecord) => void;
  selected?: readonly string[] | undefined;
}) {
  const rows = [];
  for (let index = 0; index < records.length; index += 3) {
    rows.push(records.slice(index, index + 3));
  }
  return (
    <View style={styles.grid}>
      {rows.map((row) => (
        <View key={row[0]?.id} style={styles.row}>
          {row.map((photo) => {
            const checked = selected?.includes(photo.id) ?? false;
            return (
              <Pressable
                key={photo.id}
                accessibilityRole="button"
                accessibilityLabel={`${selected ? 'Select' : 'Open'} ${photo.category} photo: ${photo.caption || photoDescription(photo.asset)}`}
                accessibilityState={selected ? { selected: checked } : undefined}
                onPress={() => onOpen(photo)}
                style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.75 : 1 }]}
              >
                <ProjectPhoto record={photo} style={StyleSheet.absoluteFill} decorative />
                <Copy variant="caption" accessible={false} tone={dark.text} style={styles.category}>
                  {photoCategories.find((item) => item.value === photo.category)?.label}
                </Copy>
                {selected && <PhotoCheck checked={checked} />}
              </Pressable>
            );
          })}
          {Array.from({ length: 3 - row.length }, (_, index) => (
            <View key={index} style={styles.filler} />
          ))}
        </View>
      ))}
    </View>
  );
}

export function ProjectGallery({
  id,
  photos,
  filter,
  setFilter,
  openPhoto,
  capture,
  compare,
}: {
  id: string;
  photos: ProjectPhotoRecord[];
  filter: GalleryFilter;
  setFilter: (value: GalleryFilter) => void;
  openPhoto: (photo: ProjectPhotoRecord) => void;
  capture?: ((category?: Category) => void) | undefined;
  compare: (options?: CompareOptions) => void;
}) {
  const { colors } = usePreviewTheme();
  const { workspace, updatePhotos } = useWorkspace();
  const [selection, setSelection] = useState<string[]>();
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [comparisonsOpen, setComparisonsOpen] = useState(false);
  const list = filter === 'all' ? photos : photos.filter((record) => record.category === filter);
  const selected = selection?.filter((item) => list.some((record) => item === record.id));
  const groups = new Map<string, ProjectPhotoRecord[]>();
  for (const photo of list) {
    const date = dateLabel.format(photo.at);
    const group = groups.get(date);
    if (group) group.push(photo);
    else groups.set(date, [photo]);
  }
  const saved = workspace.comparisons.filter((item) => item.projectId === id);
  const captureCategory = filter === 'all' ? undefined : filter;

  return (
    <View style={styles.gallery}>
      <PhotoSegments
        label="Photo category"
        value={filter}
        options={categories}
        onChange={(value) => {
          setSelection(undefined);
          setFilter(value);
        }}
      />
      {!!photos.length && (
        <View testID="gallery-toolbar" style={styles.toolbar}>
          {selected ? (
            <>
              <View
                style={styles.selectionCount}
                accessible
                accessibilityLiveRegion="polite"
                accessibilityLabel={`${selected.length} selected`}
              >
                <Copy variant="control">{selected.length}</Copy>
                <Copy variant="caption" style={styles.countLabel}>
                  selected
                </Copy>
              </View>
              <IconButton
                icon={ListChecks}
                variant="quiet"
                accessibilityLabel={
                  selected.length === list.length
                    ? 'Clear photo selection'
                    : 'Select all filtered photos'
                }
                onPress={() =>
                  setSelection(selected.length === list.length ? [] : list.map((item) => item.id))
                }
              />
              <IconButton
                icon={Tags}
                variant="quiet"
                accessibilityLabel="Change selected categories"
                disabled={!selected.length}
                onPress={() => setCategoryOpen(true)}
              />
              <IconButton
                icon={Columns2}
                variant="quiet"
                accessibilityLabel="Compare selected photos"
                disabled={!selected.length}
                onPress={() =>
                  compare({
                    before: photos.find(
                      (photo) => photo.category === 'before' && selected.includes(photo.id),
                    )?.id,
                    after: photos.find(
                      (photo) => photo.category === 'after' && selected.includes(photo.id),
                    )?.id,
                  })
                }
              />
              <ConfirmationDialog
                title={`Delete ${selected.length} selected ${selected.length === 1 ? 'photo' : 'photos'}?`}
                message="Only the selected photos and comparisons using them will be removed."
                confirmLabel="Delete photos"
                destructive
                onConfirm={() => {
                  updatePhotos(id, selected, null);
                  setSelection(undefined);
                }}
              >
                {(open) => (
                  <IconButton
                    icon={Trash2}
                    variant="dangerQuiet"
                    accessibilityLabel="Delete selected photos"
                    disabled={!selected.length}
                    onPress={open}
                  />
                )}
              </ConfirmationDialog>
              <IconButton
                icon={X}
                variant="quiet"
                accessibilityLabel="Done selecting"
                onPress={() => setSelection(undefined)}
              />
            </>
          ) : (
            <>
              {!!list.length && (
                <IconButton
                  icon={ListChecks}
                  variant="quiet"
                  accessibilityLabel="Select photos"
                  onPress={() => setSelection([])}
                />
              )}
              <View style={styles.flex} />
              <Button
                label="Comparisons"
                variant="ghost"
                onPress={() => setComparisonsOpen(true)}
              />
              {capture && !!list.length && (
                <Button
                  label="Add photos"
                  leadingIcon={Camera}
                  variant="ghost"
                  onPress={() => capture(captureCategory)}
                />
              )}
            </>
          )}
        </View>
      )}
      <Sheet
        title={`Change category for ${selected?.length ?? 0} selected`}
        open={categoryOpen}
        close={() => setCategoryOpen(false)}
      >
        {photoCategories.map((item) => (
          <ListItem
            key={item.value}
            title={item.label}
            onPress={() => {
              updatePhotos(id, selected ?? [], { category: item.value });
              setCategoryOpen(false);
              setSelection(undefined);
            }}
          />
        ))}
      </Sheet>
      {list.length ? (
        [...groups].map(([date, records]) => (
          <View key={date} style={styles.dateGroup}>
            <View style={styles.dateHeader}>
              <Copy accessibilityRole="header" variant="control">
                {date}
              </Copy>
              <Copy variant="caption" tone={colors.textSecondary}>
                {records.length} {records.length === 1 ? 'photo' : 'photos'}
              </Copy>
            </View>
            <PhotoGrid
              records={records}
              selected={selected}
              onOpen={(item) => {
                if (selected)
                  setSelection(
                    selected.includes(item.id)
                      ? selected.filter((id) => id !== item.id)
                      : [...selected, item.id],
                  );
                else openPhoto(item);
              }}
            />
          </View>
        ))
      ) : (
        <View style={styles.empty}>
          <Copy accessibilityRole="header" variant="heading">
            {filter === 'all' ? 'No project photos' : `No ${filter} photos`}
          </Copy>
          {capture && (
            <Button
              label={filter === 'all' ? 'Capture a photo' : `Capture ${filter} photos`}
              variant="ghost"
              leadingIcon={Camera}
              onPress={() => capture(captureCategory)}
            />
          )}
        </View>
      )}
      <Sheet title="Comparisons" open={comparisonsOpen} close={() => setComparisonsOpen(false)}>
        {!saved.length && (
          <Copy tone={colors.textSecondary} variant="caption">
            Pair a Before and an After photo to show what changed.
          </Copy>
        )}
        {!!saved.length && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.previews}
          >
            {saved.map((item) => {
              const pair = comparisonPhotos(photos, item);
              if (!pair) return null;
              const date = dateLabel.format(pair.after.at);
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Open comparison from ${date}`}
                  onPress={() => {
                    setComparisonsOpen(false);
                    compare({ comparison: item.id });
                  }}
                  style={styles.preview}
                >
                  <View style={styles.previewPair}>
                    <ProjectPhoto record={pair.before} style={styles.half} decorative />
                    <ProjectPhoto record={pair.after} style={styles.half} decorative />
                  </View>
                  <Copy variant="caption" tone={colors.textSecondary} style={styles.previewDate}>
                    {pair.before.asset === syntheticBefore && pair.after.asset === syntheticAfter
                      ? 'Synthetic demo'
                      : 'Demo comparison'}
                  </Copy>
                  <Copy variant="caption" tone={colors.textSecondary}>
                    {previewDate.format(pair.after.at)}
                  </Copy>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        <Button
          label="New comparison"
          leadingIcon={Plus}
          onPress={() => {
            setComparisonsOpen(false);
            compare();
          }}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  gallery: { gap: spacing.sm },
  toolbar: {
    flexDirection: 'row',
    minHeight: sizing.primaryButton,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  flex: { flex: 1, minWidth: 0 },
  selectionCount: { flex: 1, minWidth: 44, justifyContent: 'center' },
  countLabel: { fontSize: 12, lineHeight: 17 },
  grid: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.xs },
  filler: { flex: 1 },
  tile: {
    flex: 1,
    minHeight: sizing.touchTarget,
    aspectRatio: 1,
    borderRadius: radii.button,
    overflow: 'hidden',
  },
  category: {
    position: 'absolute',
    bottom: spacing.xs,
    left: spacing.xs,
    paddingHorizontal: spacing.xs,
    fontSize: 12,
    lineHeight: 17,
    borderRadius: spacing.xs,
    backgroundColor: dark.background,
  },
  dateGroup: { gap: spacing.xs, paddingBottom: spacing.sm },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: spacing.xs,
    flexWrap: 'wrap',
  },
  previews: { gap: spacing.sm },
  preview: { width: 232, gap: spacing.xs },
  previewPair: {
    flexDirection: 'row',
    borderRadius: radii.button,
    overflow: 'hidden',
    gap: 2,
    aspectRatio: 1.8,
  },
  previewDate: { paddingTop: spacing.xs },
  half: { flex: 1 },
  empty: { alignItems: 'flex-start', paddingTop: spacing.lg },
});
