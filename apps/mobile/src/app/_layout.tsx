import { useState } from 'react';
import { useColorScheme } from 'react-native';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { resolveTheme, themes, type ThemeMode } from '@jobsnap/design-tokens';
import regular from '../../../../packages/design-tokens/fonts/Inter-400.ttf';
import medium from '../../../../packages/design-tokens/fonts/Inter-500.ttf';
import semibold from '../../../../packages/design-tokens/fonts/Inter-600.ttf';
import bold from '../../../../packages/design-tokens/fonts/Inter-700.ttf';
import { PreviewThemeContext } from '../design/theme';
import { homeHref } from '../navigation/config';
import { WorkspaceProvider } from '../workday/store';
import '../env';

const fonts = {
  'Inter-400': regular,
  'Inter-500': medium,
  'Inter-600': semibold,
  'Inter-700': bold,
};

export default function RootLayout() {
  const [mode, setMode] = useState<ThemeMode>('system');
  const system = useColorScheme();
  const scheme = resolveTheme(mode, system);
  const colors = themes[scheme];
  const [fontsLoaded] = useFonts(fonts);
  const navigationTheme = {
    ...(scheme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      primary: colors.link,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.divider,
      notification: colors.attention,
    },
  };

  return (
    <SafeAreaProvider>
      <PreviewThemeContext.Provider value={{ colors, mode, setMode, fontsLoaded }}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <WorkspaceProvider>
          <ThemeProvider value={navigationTheme}>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="(tabs)" />
              <Stack.Screen
                name="capture"
                getId={() => 'capture'}
                options={{ title: 'Capture', presentation: 'fullScreenModal', animation: 'none' }}
              />
              <Stack.Screen name="workday/[panel]" options={{ presentation: 'fullScreenModal' }} />
              <Stack.Screen name="project-preview/[id]" />
              <Stack.Screen
                name="project-media/[id]"
                options={{ presentation: 'fullScreenModal', animation: 'none' }}
              />
              <Stack.Protected guard={__DEV__} redirectTo={homeHref}>
                <Stack.Screen name="dev" />
              </Stack.Protected>
            </Stack>
          </ThemeProvider>
        </WorkspaceProvider>
      </PreviewThemeContext.Provider>
    </SafeAreaProvider>
  );
}
