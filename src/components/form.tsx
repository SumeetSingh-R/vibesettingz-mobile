// The pieces a form is filled in with on a phone: a choice from a list, an on/off switch, a number to step.
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

import { Button, Field, Hint } from './ui';

type Key = string | number;
type SelectProps<T extends Key> = { label: string; options: readonly (readonly [T, string])[]; value: T | null; onChange: (next: T | null) => void; empty?: string | false; hint?: string };

/** One choice from a list. Tapping the field opens the list from the bottom of the screen. */
export function Select<T extends Key>({ label, options, value, onChange, empty, hint }: SelectProps<T>) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const none = empty === false ? null : empty ?? t('Choose…');
  const current = options.find(([key]) => key === value)?.[1] ?? null;
  const pick = (next: T | null) => { onChange(next); setOpen(false); };
  return (
    <Field label={label} hint={hint}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${current ?? none ?? ''}`} onPress={() => setOpen(true)} style={styles.select}>
        <Text style={[styles.selectText, !current && styles.muted]} numberOfLines={1}>{current ?? none}</Text><Text style={styles.caret}>▾</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.shade} onPress={() => setOpen(false)} accessibilityLabel={t('Close')} />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <Text accessibilityRole="header" style={styles.sheetTitle}>{label}</Text>
          <ScrollView style={styles.list}>
            {none !== null ? <Option name={none} on={value === null} onPress={() => pick(null)} /> : null}
            {options.map(([key, name]) => <Option key={String(key)} name={name} on={key === value} onPress={() => pick(key)} />)}
          </ScrollView>
          <Button kind="outline" label={t('Close')} onPress={() => setOpen(false)} />
        </SafeAreaView>
      </Modal>
    </Field>
  );
}
function Option({ name, on, onPress }: { name: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={onPress} style={({ pressed }) => [styles.option, (on || pressed) && styles.optionOn]}>
      <Text style={[styles.optionText, on && styles.optionTextOn]}>{name}</Text>{on ? <Text style={styles.optionTextOn}>✓</Text> : null}
    </Pressable>
  );
}

/** An on/off switch with its label beside it. */
export function Toggle({ checked, onChange, label, hint, disabled = false }: { checked: boolean; onChange: (next: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <View style={styles.toggle}>
      <View style={styles.grow}><Text style={styles.toggleLabel}>{label}</Text>{hint ? <Hint>{hint}</Hint> : null}</View>
      <Switch value={checked} onValueChange={onChange} disabled={disabled} accessibilityLabel={label} trackColor={{ true: Colors.accent, false: Colors.line }} thumbColor="#fff" />
    </View>
  );
}

/** A number moved up and down in steps, between two limits. */
export function Stepper({ value, min, max, step = 1, onChange, label }: { value: number; min: number; max: number; step?: number; onChange: (next: number) => void; label: string }) {
  const t = useT();
  const move = (by: number) => onChange(Math.min(max, Math.max(min, value + by)));
  return (
    <View style={styles.stepper} accessibilityLabel={label}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('Lower')} disabled={value <= min} onPress={() => move(-step)} style={[styles.step, value <= min && styles.off]}><Text style={styles.stepText}>−</Text></Pressable>
      <Text style={styles.stepValue}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t('Higher')} disabled={value >= max} onPress={() => move(step)} style={[styles.step, value >= max && styles.off]}><Text style={styles.stepText}>+</Text></Pressable>
    </View>
  );
}

/** A dialog in the middle of the screen. */
export function Dialog({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.dialogWrap}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <ScrollView style={styles.dialogScroll} contentContainerStyle={styles.dialog} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  select: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.card, paddingHorizontal: Spacing.three, backgroundColor: Colors.surface },
  selectText: { flex: 1, fontFamily: Fonts.text, fontSize: 17, color: Colors.ink },
  muted: { color: Colors.muted },
  caret: { fontSize: 16, color: Colors.accentText },
  shade: { flex: 1, backgroundColor: 'rgba(42,31,61,0.45)' },
  sheet: { maxHeight: '75%', backgroundColor: Colors.bg, borderTopLeftRadius: Radius.sheet, borderTopRightRadius: Radius.sheet, padding: Spacing.three, gap: Spacing.two, marginTop: -Radius.sheet },
  sheetTitle: { fontFamily: Fonts.display, fontSize: 21, color: Colors.ink },
  list: { flexGrow: 0 },
  option: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.three, borderRadius: 14 },
  optionOn: { backgroundColor: Colors.raised },
  optionText: { fontFamily: Fonts.text, fontSize: 17, color: Colors.ink },
  optionTextOn: { fontFamily: Fonts.textBold, fontSize: 17, color: Colors.accentText },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 52 },
  grow: { flex: 1 },
  toggleLabel: { fontFamily: Fonts.textBold, fontSize: 16, color: Colors.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  step: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.raised },
  stepText: { fontFamily: Fonts.textBold, fontSize: 24, lineHeight: 28, color: Colors.accentText },
  stepValue: { minWidth: 44, textAlign: 'center', fontFamily: Fonts.display, fontSize: 24, color: Colors.ink },
  off: { opacity: 0.4 },
  dialogWrap: { flex: 1, justifyContent: 'center', padding: Spacing.three, backgroundColor: 'rgba(42,31,61,0.45)' },
  dialogScroll: { flexGrow: 0, maxWidth: 520, width: '100%', alignSelf: 'center' },
  dialog: { backgroundColor: Colors.bg, borderRadius: Radius.sheet, padding: Spacing.four, gap: Spacing.three },
});
