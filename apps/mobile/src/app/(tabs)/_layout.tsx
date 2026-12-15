import { Tabs, usePathname } from 'expo-router';
import { usePreviewTheme } from '../../design/theme';
import { destinations, isContactEditorPath } from '../../navigation/config';
import { PrimaryTabBar } from '../../navigation/tab-bar';

export const unstable_settings = { initialRouteName: 'index' };

export default function PrimaryLayout() {
  const editor = isContactEditorPath(usePathname());
  const { colors } = usePreviewTheme();
  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) => (editor ? null : <PrimaryTabBar {...props} />)}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
    >
      {destinations.map(({ name, label }) => (
        <Tabs.Screen key={name} name={name} options={{ title: label }} />
      ))}
    </Tabs>
  );
}
