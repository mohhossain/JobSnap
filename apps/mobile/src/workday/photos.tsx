import { Image, View, type StyleProp, type ViewStyle } from 'react-native';
import { ImageIcon } from 'lucide-react-native';
import { usePreviewTheme } from '../design/theme';
import { Glyph } from '../ui/primitives';
import type { PhotoAsset, ProjectPhotoRecord } from './model';
import deck from '../../assets/workday/deck.jpg';
import deckDetail from '../../assets/workday/deck-detail.jpg';
import gate from '../../assets/workday/gate.jpg';
import cabinets from '../../assets/workday/cabinets.jpg';

import shedBefore from '../../assets/dev/photo-polish/shed-before.jpg';
import shedAfter from '../../assets/dev/photo-polish/shed-after.jpg';

const photos = {
  'deck-detail': {
    source: deckDetail,
    label: 'Portrait detail of the cedar deck',
    ratio: 440 / 600,
  },
  deck: { source: deck, label: 'Stained cedar deck and stairs behind a home', ratio: 800 / 600 },
  gate: { source: gate, label: 'Wooden garden gate and adjoining fence', ratio: 384 / 256 },
  cabinets: { source: cabinets, label: 'Kitchen cabinets after installation', ratio: 384 / 306 },
  'shed-before': {
    source: shedBefore,
    label: 'Synthetic image of the shed before restoration',
    ratio: 1200 / 800,
  },
  'shed-after': {
    source: shedAfter,
    label: 'Synthetic image of the shed after restoration',
    ratio: 1200 / 800,
  },
};

export const photoAspectRatio = (asset: PhotoAsset) => photos[asset].ratio;
export const photoDescription = (asset: PhotoAsset) => photos[asset].label;

export function ProjectPhoto({
  record,
  style,
  decorative = false,
  asset,
  fit = 'cover',
}: {
  record?: ProjectPhotoRecord | undefined;
  asset?: PhotoAsset | undefined;
  fit?: 'cover' | 'contain';
  style: StyleProp<ViewStyle>;
  decorative?: boolean;
}) {
  const { colors } = usePreviewTheme();
  const key = record?.asset ?? asset;
  const photo = key ? photos[key] : undefined;
  return (
    <View
      style={[
        {
          overflow: 'hidden',
          backgroundColor: colors.surface,
          justifyContent: 'center',
          alignItems: 'center',
        },
        style,
      ]}
    >
      {photo ? (
        <Image
          source={photo.source}
          accessibilityLabel={decorative ? undefined : photo.label}
          accessible={!decorative}
          resizeMode={fit}
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <View
          accessibilityLabel={decorative ? undefined : 'No project photo'}
          accessible={!decorative}
        >
          <Glyph icon={ImageIcon} color={colors.textSecondary} />
        </View>
      )}
    </View>
  );
}
