import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowRight, ClipboardList, Plus, RotateCcw } from 'lucide-react-native';
import { spacing, themeModes } from '@jobsnap/design-tokens';
import { productConfig } from '@jobsnap/core';
import { usePreviewTheme } from '../../design/theme';
import { Button, IconButton } from '../../ui/actions';
import { ConfirmationDialog } from '../../ui/confirmation';
import {
  EmptyState,
  InlineAlert,
  LoadingIndicator,
  OfflineBanner,
  Skeleton,
  StatusBadge,
  UploadStatus,
} from '../../ui/feedback';
import { Checkbox, SearchInput, SegmentedControl, TextArea, TextInput } from '../../ui/forms';
import { Card, Divider, ListItem, ScreenContainer, SectionHeader } from '../../ui/layout';
import { Copy } from '../../ui/primitives';

const appearances = themeModes.map((value) => ({
  value,
  label: { light: 'Light', dark: 'Dark', system: 'System' }[value],
}));
const categories = [
  { value: 'before', label: 'Before' },
  { value: 'progress', label: 'Progress' },
  { value: 'after', label: 'After' },
] as const;
const sampleJobs = [
  { title: 'Gate repair', detail: '42 Birch Street', status: 'scheduled' },
  { title: 'Deck refinishing', detail: '18 Cedar Lane', status: 'inProgress' },
  { title: 'Rail replacement', detail: '9 Orchard Road', status: 'completed' },
  { title: 'Exterior trim', detail: '61 Oak Avenue', status: 'archived' },
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Divider />
      <SectionHeader title={title} />
      {children}
    </View>
  );
}

export default function ComponentShowcase() {
  const { colors, mode, setMode } = usePreviewTheme();
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [checked, setChecked] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [category, setCategory] = useState<(typeof categories)[number]['value']>('before');
  const [result, setResult] = useState('');
  const [formResult, setFormResult] = useState('');
  const [offline, setOffline] = useState(true);
  const [upload, setUpload] = useState(0);
  const [running, setRunning] = useState(false);
  const [sampleDeleted, setSampleDeleted] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timeout = setTimeout(() => {
      const next = Math.min(1, upload + 0.125);
      setUpload(next);
      if (next === 1) setRunning(false);
    }, 300);
    return () => clearTimeout(timeout);
  }, [running, upload]);

  function startSimulation() {
    setUpload(0);
    setRunning(true);
  }

  const filtered = sampleJobs.filter(
    (job) =>
      (!sampleDeleted || job.status !== 'archived') &&
      `${job.title} ${job.detail}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <ScreenContainer scroll keyboardAware>
      <View style={styles.section}>
        <Copy variant="caption" tone={colors.textSecondary}>
          {productConfig.name} / UI library
        </Copy>
        <Copy variant="title" accessibilityRole="header">
          Component showcase
        </Copy>
        <Copy tone={colors.textSecondary}>Sample jobs and simulated actions.</Copy>
        <SegmentedControl
          label="Appearance"
          options={appearances}
          value={mode}
          onChange={setMode}
        />
      </View>

      <Section title="Actions">
        <View style={styles.row}>
          <Button
            label="Add note"
            leadingIcon={Plus}
            onPress={() => setResult('Add note selected.')}
          />
          <Button
            label="Save draft"
            variant="secondary"
            trailingIcon={ArrowRight}
            onPress={() => setResult('Draft action selected.')}
          />
          <Button label="Edit" variant="outline" onPress={() => setResult('Edit selected.')} />
          <Button label="Skip" variant="ghost" onPress={() => setResult('Skipped.')} />
          <ConfirmationDialog
            title="Remove sample job?"
            message="Exterior trim will disappear from this preview."
            confirmLabel="Remove"
            destructive
            onConfirm={() => {
              setSampleDeleted(true);
              setResult('Sample job removed.');
            }}
            onCancel={() => setResult('Removal canceled.')}
          >
            {(open) => (
              <Button
                label="Remove sample"
                variant="destructive"
                disabled={sampleDeleted}
                onPress={open}
              />
            )}
          </ConfirmationDialog>
        </View>
        <View style={styles.row}>
          <Button label="Saving" loading onPress={() => undefined} />
          <Button label="Unavailable" variant="outline" disabled onPress={() => undefined} />
          <IconButton
            icon={RotateCcw}
            accessibilityLabel="Reset demo actions"
            variant="outline"
            onPress={() => {
              setResult('Demo actions reset.');
              setSampleDeleted(false);
            }}
          />
        </View>
        {!!result && (
          <Copy accessibilityLiveRegion="polite" tone={colors.textSecondary}>
            {result}
          </Copy>
        )}
      </Section>

      <Section title="Inputs">
        <TextInput
          label="Job title"
          value={title}
          onChangeText={setTitle}
          autoCapitalize="sentences"
          placeholder="e.g. Deck refinishing"
          {...(attempted && !title.trim()
            ? { error: 'Enter a job title.' }
            : { helper: 'Use a name the crew will recognize.' })}
        />
        <TextArea
          label="Field notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="Record the condition on arrival"
        />
        <Checkbox
          label="Include notes in the sample report"
          checked={checked}
          onChange={setChecked}
        />
        <TextInput label="Job reference" value="JS-024" disabled />
        <ConfirmationDialog
          title="Confirm sample details?"
          message="This confirms the sample details in this preview."
          confirmLabel="Confirm"
          onConfirm={() => setFormResult('Sample details confirmed.')}
          onCancel={() => setFormResult('Confirmation canceled.')}
        >
          {(open) => (
            <Button
              variant="outline"
              label="Review sample"
              onPress={() => {
                setAttempted(true);
                if (title.trim()) open();
              }}
            />
          )}
        </ConfirmationDialog>
        {!!formResult && (
          <Copy accessibilityLiveRegion="polite" tone={colors.textSecondary}>
            {formResult}
          </Copy>
        )}
      </Section>

      <Section title="Job list">
        <SearchInput
          label="Search sample jobs"
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          placeholder="Name or street"
        />
        {filtered.length ? (
          filtered.map((job, index) => (
            <View key={job.title}>
              {index > 0 && <Divider />}
              <ListItem
                title={job.title}
                detail={job.detail}
                accessory={<StatusBadge status={job.status} appearance="inline" />}
              />
            </View>
          ))
        ) : (
          <EmptyState
            title="No matching jobs"
            icon={ClipboardList}
            action={{ label: 'Clear search', onPress: () => setQuery('') }}
          />
        )}
      </Section>

      <Section title="Photo category">
        <SegmentedControl
          label="Photo category"
          options={categories}
          value={category}
          onChange={setCategory}
        />
        <EmptyState title={`No ${category} photos`} />
      </Section>

      <Section title="Feedback">
        <Card>
          <LoadingIndicator label="Loading sample job" />
          <Skeleton />
        </Card>
        <InlineAlert variant="info" title="Preview mode" message="Actions use sample data." />
        <InlineAlert variant="success" title="Validation passed" />
        <InlineAlert variant="warning" title="Review photo category" />
        <InlineAlert
          variant="error"
          title="Sample upload failed"
          message="Try the simulation again."
        />
        <Checkbox label="Show offline state" checked={offline} onChange={setOffline} />
        {offline && <OfflineBanner />}
        <UploadStatus
          state={
            running
              ? { kind: 'uploading', progress: upload }
              : upload === 1
                ? { kind: 'complete' }
                : { kind: 'pending' }
          }
        />
        <Button
          label="Simulate upload"
          variant="outline"
          loading={running}
          onPress={startSimulation}
        />
      </Section>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
