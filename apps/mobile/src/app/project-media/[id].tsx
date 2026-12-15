import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { dark, spacing } from '@jobsnap/design-tokens';
import { PreviewThemeContext, usePreviewTheme } from '../../design/theme';
import { ShellHeader } from '../../navigation/screen';
import { EmptyState } from '../../ui/feedback';
import { captureForProject, photoRecords } from '../../workday/model';
import { PhotoComparisonScreen } from '../../workday/photo-comparison';
import { PhotoViewer } from '../../workday/photo-viewer';
import { useWorkspace } from '../../workday/store';

export default function ProjectMedia() {
  const router = useRouter();
  const theme = usePreviewTheme();
  const focused = useIsFocused();
  const { id, view, photo, filter, before, after, comparison } = useLocalSearchParams<{
    id: string;
    view?: string;
    photo?: string;
    filter?: string;
    before?: string;
    after?: string;
    comparison?: string;
  }>();
  const { workspace } = useWorkspace();
  const project = workspace.projects.find((item) => item.id === id);
  const records = photoRecords(workspace, id);
  const back = () => {
    if (router.canGoBack()) router.back();
    else if (project)
      router.replace({ pathname: '/project-preview/[id]', params: { id, section: 'photos' } });
    else router.replace('/projects');
  };
  const colors = view === 'compare' ? theme.colors : dark;
  return (
    <PreviewThemeContext.Provider value={{ ...theme, colors }}>
      {focused && <StatusBar style={colors.background === dark.background ? 'light' : 'dark'} />}
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        {!project ? (
          <>
            <ShellHeader title="Project media" onBack={back} />
            <View style={{ padding: spacing.md }}>
              <EmptyState title="Project unavailable" />
            </View>
          </>
        ) : view === 'compare' ? (
          <PhotoComparisonScreen
            key={comparison ?? id}
            project={project}
            records={records}
            beforeId={before}
            afterId={after}
            comparisonId={comparison}
            back={back}
            capture={(category) => router.navigate(captureForProject(id, category))}
          />
        ) : (
          <PhotoViewer
            key={`${id}-${photo}`}
            projectId={id}
            records={records}
            photoId={photo}
            filter={filter}
            back={back}
          />
        )}
      </SafeAreaView>
    </PreviewThemeContext.Provider>
  );
}
