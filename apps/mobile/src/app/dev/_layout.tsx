import { Stack } from 'expo-router';
import { usePreviewTheme } from '../../design/theme';

export default function DevelopmentLayout() {
  const { colors } = usePreviewTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
      }}
    >
      <Stack.Screen name="workday" options={{ title: 'Workday states' }} />
      <Stack.Screen name="design" options={{ title: 'Design preview' }} />
      <Stack.Screen name="components" options={{ title: 'Component showcase' }} />
    </Stack>
  );
}
