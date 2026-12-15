import { Stack } from 'expo-router';
import { usePreviewTheme } from '../../../design/theme';

export default function DetailStack() {
  const { colors } = usePreviewTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
      }}
    />
  );
}
