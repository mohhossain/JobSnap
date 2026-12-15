import { useRouter } from 'expo-router';
import { Button } from '../../ui/actions';
import { SegmentedControl } from '../../ui/forms';
import { ScreenContainer, SectionHeader } from '../../ui/layout';
import type { WorkspaceMode } from '../../workday/model';
import { photoPolishProject } from '../../workday/photo-polish-fixture';
import { useWorkspace } from '../../workday/store';

const states: { value: WorkspaceMode; label: string }[] = [
  { value: 'populated', label: 'Populated' },
  { value: 'empty', label: 'Empty' },
  { value: 'loading', label: 'Loading' },
  { value: 'error', label: 'Error' },
  { value: 'offline', label: 'Offline' },
];

export default function WorkdayDevelopment() {
  const { mode, setMode, loadPhotoPolishFixture } = useWorkspace();
  const router = useRouter();
  return (
    <ScreenContainer scroll>
      <SectionHeader title="Workday states" />
      <SegmentedControl label="Workspace state" options={states} value={mode} onChange={setMode} />
      <Button
        label="Open 84-photo demo"
        variant="outline"
        onPress={() => {
          loadPhotoPolishFixture();
          router.push({
            pathname: '/project-preview/[id]',
            params: { id: photoPolishProject, section: 'photos' },
          });
        }}
      />
      <Button label="Open workday" onPress={() => router.replace('/')} />
    </ScreenContainer>
  );
}
