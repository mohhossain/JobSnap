import { View } from 'react-native';
import { Hammer, House, Trees } from 'lucide-react-native';
import { radii } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { logoOptions, type LogoMark } from './data';

const icons = { workshop: Hammer, timber: Trees, roofline: House };

export function BusinessLogo({ logo }: { logo: LogoMark }) {
  const { colors } = usePreviewTheme();
  const Icon = icons[logo];
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${logoOptions.find(({ id }) => id === logo)?.label} sample logo`}
      style={{
        width: 56,
        height: 56,
        borderRadius: radii.button,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.selectedSurface,
      }}
    >
      <Icon size={32} color={colors.selectedText} />
    </View>
  );
}
