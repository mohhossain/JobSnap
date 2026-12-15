import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation, usePreventRemove } from 'expo-router';
import { spacing } from '@jobsnap/design-tokens';
import { usePreviewTheme } from '../design/theme';
import { Button } from '../ui/actions';
import { Copy } from '../ui/primitives';
import { Sheet } from '../ui/sheet';
import { ContactScreen, contactColumn } from './screen';

type Errors<T> = Partial<Record<keyof T, string>>;

export function RecordEditor<T extends object>({
  title,
  saveLabel,
  initial,
  validate,
  back,
  commit,
  children,
}: {
  title: string;
  saveLabel: string;
  initial: T;
  validate: (draft: T) => Errors<T>;
  back: () => void;
  commit: (draft: T) => (() => void) | undefined;
  children: (draft: T, patch: (values: Partial<T>) => void, errors: Errors<T>) => ReactNode;
}) {
  const { colors } = usePreviewTheme();
  const navigation = useNavigation();
  const [draft, setDraft] = useState(initial);
  const [attempted, setAttempted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const exitAction = useRef<(() => void) | undefined>(undefined);
  const dirty = JSON.stringify(initial) !== JSON.stringify(draft);
  const guard = dirty && !leaving;
  const errors = attempted ? validate(draft) : {};
  const invalid = Object.keys(errors).length > 0;

  usePreventRemove(guard, ({ data }) => {
    exitAction.current = () => navigation.dispatch(data.action);
    setConfirmDiscard(true);
  });
  useEffect(() => {
    if (!leaving) return;
    const proceed = exitAction.current;
    exitAction.current = undefined;
    proceed?.();
  }, [leaving]);
  useEffect(() => {
    if (Platform.OS !== 'web' || !guard) return;
    const protect = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [guard]);

  function requestBack() {
    if (!guard) {
      back();
      return;
    }
    exitAction.current = back;
    setConfirmDiscard(true);
  }

  function save() {
    if (leaving || exitAction.current) return;
    setAttempted(true);
    setFailed(false);
    if (Object.keys(validate(draft)).length) return;
    const next = commit(draft);
    if (!next) {
      setFailed(true);
      return;
    }
    exitAction.current = next;
    setLeaving(true);
  }

  function continueEditing() {
    exitAction.current = undefined;
    setConfirmDiscard(false);
  }

  return (
    <ContactScreen title={title} back={requestBack} scroll={false} dedicated>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.fields}>
          {children(draft, (values) => setDraft((current) => ({ ...current, ...values })), errors)}
        </ScrollView>
        <View
          style={[
            styles.footer,
            { borderColor: colors.divider, backgroundColor: colors.background },
          ]}
        >
          {(invalid || failed) && (
            <Copy variant="caption" tone={colors.errorText} accessibilityLiveRegion="polite">
              {invalid ? 'Review the highlighted fields.' : 'Could not save changes. Try again.'}
            </Copy>
          )}
          <Button label={saveLabel} disabled={leaving} onPress={save} />
        </View>
      </KeyboardAvoidingView>
      <Sheet title="Discard unsaved changes?" open={confirmDiscard} close={continueEditing}>
        <Copy>Your edits will be lost.</Copy>
        <Button label="Keep editing" variant="outline" onPress={continueEditing} />
        <Button
          label="Discard changes"
          variant="destructive"
          onPress={() => {
            setConfirmDiscard(false);
            setLeaving(true);
          }}
        />
      </Sheet>
    </ContactScreen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  fields: { ...contactColumn, gap: spacing.md },
  footer: { ...contactColumn, gap: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth },
});
