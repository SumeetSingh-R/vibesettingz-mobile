// The few building blocks every screen is made of.
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Gradients, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { useNav } from '@/lib/nav';

export type ScrollRef = React.ComponentRef<typeof ScrollView>;

/**
 * A page: the soft wash at the top, content that scrolls, kept to a readable width on tablets.
 * `footer` stays fixed above the keyboard (the message box of a conversation).
 */
export function Screen({ children, tabs = false, footer, scrollRef }: { children: ReactNode; tabs?: boolean; footer?: ReactNode; scrollRef?: React.RefObject<ScrollRef | null> }) {
  return (
    <View style={styles.screen}>
      <LinearGradient colors={[Colors.wash, Colors.bg]} style={styles.wash} />
      <SafeAreaView style={styles.safe} edges={tabs ? ['top'] : ['top', 'bottom']}>
        <KeyboardAvoidingView style={styles.safe} behavior="padding">
          <ScrollView ref={scrollRef} contentContainerStyle={[styles.content, tabs && styles.contentTabs]} keyboardShouldPersistTaps="handled">
            <View style={styles.column}>{children}</View>
          </ScrollView>
          {footer ? <View style={styles.footer}><View style={styles.column}>{footer}</View></View> : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

/**
 * The way back, at the top of a screen that opened on top of another. It returns to wherever the
 * person came from; opened directly (a link, a notification), it goes to `to` and says so.
 */
export function Back({ label, to }: { label: string; to?: string }) {
  const nav = useNav();
  const t = useT();
  return <Pressable accessibilityRole="button" onPress={() => nav.back(to)} hitSlop={8} style={styles.back}><Text style={styles.backText}>‹ {nav.canGoBack() ? t('Back') : label}</Text></Pressable>;
}

export function Title(props: TextProps) { return <Text accessibilityRole="header" {...props} style={[styles.title, props.style]} />; }
export function Heading(props: TextProps) { return <Text accessibilityRole="header" {...props} style={[styles.heading, props.style]} />; }
export function Body(props: TextProps) { return <Text {...props} style={[styles.body, props.style]} />; }
export function Strong(props: TextProps) { return <Text {...props} style={[styles.body, styles.strong, props.style]} />; }
export function Hint(props: TextProps) { return <Text {...props} style={[styles.hint, props.style]} />; }
export function ErrorText(props: TextProps) { return <Text accessibilityRole="alert" {...props} style={[styles.body, styles.error, props.style]} />; }

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

type ButtonProps = { label: string; onPress: () => void; kind?: 'primary' | 'outline' | 'link' | 'danger' | 'soft'; busy?: boolean; disabled?: boolean; small?: boolean };
export function Button({ label, onPress, kind = 'primary', busy = false, disabled = false, small = false }: ButtonProps) {
  const off = disabled || busy;
  if (kind === 'link') {
    return <Pressable accessibilityRole="button" onPress={onPress} disabled={off} hitSlop={8} style={styles.linkButton}><Text style={styles.linkText}>{label}</Text></Pressable>;
  }
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: off, busy }} onPress={onPress} disabled={off} style={({ pressed }) => [styles.button, small && styles.buttonSmall, kind === 'outline' && styles.outline, kind === 'danger' && styles.danger, kind === 'soft' && styles.soft, (pressed || off) && styles.dim]}>
      {kind === 'primary' ? <LinearGradient colors={Gradients.button} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
      {busy ? <ActivityIndicator color={kind === 'primary' || kind === 'danger' ? '#fff' : Colors.accent} /> : <Text style={[styles.buttonText, small && styles.buttonTextSmall, (kind === 'outline' || kind === 'soft') && styles.outlineText]}>{label}</Text>}
    </Pressable>
  );
}

/** One choice out of a few, as a row of pills. */
export function Pills<T extends string>({ options, value, onChange, label }: { options: readonly (readonly [T, string])[]; value: T; onChange: (next: T) => void; label: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.pills}>
      {options.map(([key, name]) => (
        <Pressable key={key} accessibilityRole="radio" accessibilityState={{ selected: key === value }} onPress={() => onChange(key)} style={[styles.pill, key === value && styles.pillOn]}>
          <Text style={[styles.pillText, key === value && styles.pillTextOn]}>{name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** A text box with the app's look. */
export function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor={Colors.muted} accessibilityLabel={props.placeholder} {...props} style={[styles.input, props.multiline && styles.inputTall, props.style]} />;
}
/** A label above whatever is being filled in. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text>{children}{hint ? <Hint>{hint}</Hint> : null}</View>;
}
/** A small label: `focus` for something happening now, `plain` for a quiet fact. */
export function Tag({ label, kind = 'plain' }: { label: string; kind?: 'plain' | 'focus' | 'you' }) {
  return <View style={[styles.tag, kind !== 'plain' && styles.tagFocus]}><Text style={[styles.tagText, kind !== 'plain' && styles.tagFocusText]}>{label}</Text></View>;
}
/** A message that sits above the content: something the person should know, not an error. */
export function Notice({ children }: { children: ReactNode }) {
  return <View style={styles.notice}><Text style={styles.noticeText}>{children}</Text></View>;
}
/** A section that opens and closes. */
export function Fold({ title, children, open: initial = false }: { title: string; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <View style={styles.fold}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.foldHead}>
        <Text style={styles.foldTitle}>{title}</Text><Text style={styles.foldMark}>{open ? '−' : '+'}</Text>
      </Pressable>
      {open ? <View style={styles.foldBody}>{children}</View> : null}
    </View>
  );
}
/** A row of things side by side that wraps on a narrow screen. */
export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}
/** A tick box with its sentence. */
export function Check({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => onChange(!checked)} style={styles.check}>
      <View style={[styles.box, checked && styles.boxOn]}>{checked ? <Text style={styles.tick}>✓</Text> : null}</View>
      <Text style={styles.checkText}>{label}</Text>
    </Pressable>
  );
}
/** Several choices out of a few: tap to add or remove one. */
export function Chips<T extends string>({ options, values, onToggle, label }: { options: readonly (readonly [T, string])[]; values: readonly T[]; onToggle: (key: T) => void; label: string }) {
  return (
    <View accessibilityLabel={label} style={styles.pills}>
      {options.map(([key, name]) => {
        const on = values.includes(key);
        return (
          <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => onToggle(key)} style={[styles.pill, on && styles.pillOn]}>
            <Text style={[styles.pillText, on && styles.pillTextOn]}>{name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
/** A question with a yes and a no, shown in place of the button that raised it. */
export function Confirm({ question, yes, no, onYes, onNo, busy = false }: { question: string; yes: string; no: string; onYes: () => void; onNo: () => void; busy?: boolean }) {
  return (
    <View style={styles.confirm}>
      <Strong>{question}</Strong>
      <Row><Button kind="danger" label={yes} onPress={onYes} busy={busy} /><Button kind="link" label={no} onPress={onNo} /></Row>
    </View>
  );
}

export function Loading({ label }: { label: string }) {
  return <View style={styles.loading} accessibilityLabel={label}><ActivityIndicator color={Colors.accent} /><Hint>{label}</Hint></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  wash: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  safe: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'center', paddingHorizontal: Spacing.three, paddingTop: Spacing.three, paddingBottom: Spacing.five },
  contentTabs: { paddingBottom: 110 },
  column: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  title: { fontFamily: Fonts.display, fontSize: 30, lineHeight: 36, color: Colors.ink, letterSpacing: -0.3 },
  heading: { fontFamily: Fonts.display, fontSize: 21, lineHeight: 27, color: Colors.ink },
  body: { fontFamily: Fonts.text, fontSize: 17, lineHeight: 26, color: Colors.ink },
  strong: { fontFamily: Fonts.textBold },
  hint: { fontFamily: Fonts.text, fontSize: 14, lineHeight: 20, color: Colors.muted },
  error: { color: Colors.warn, fontFamily: Fonts.textMedium },
  card: { backgroundColor: Colors.surface, borderColor: Colors.line, borderWidth: 1, borderRadius: Radius.card, padding: Spacing.three, gap: Spacing.two },
  button: { minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.four, overflow: 'hidden' },
  outline: { borderWidth: 1.5, borderColor: Colors.accent, backgroundColor: Colors.surface },
  dim: { opacity: 0.6 },
  buttonText: { fontFamily: Fonts.textBold, fontSize: 17, color: '#fff' },
  outlineText: { color: Colors.accentText },
  linkButton: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontFamily: Fonts.textBold, fontSize: 16, color: Colors.accentText, textDecorationLine: 'underline' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  pill: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.three, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface },
  pillOn: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  pillText: { fontFamily: Fonts.textBold, fontSize: 15, color: Colors.ink },
  pillTextOn: { color: '#fff' },
  loading: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  footer: { alignItems: 'center', paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderTopWidth: 1, borderTopColor: Colors.line, backgroundColor: Colors.surface },
  back: { minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' },
  backText: { fontFamily: Fonts.textBold, fontSize: 16, color: Colors.accentText },
  buttonSmall: { minHeight: 44, paddingHorizontal: Spacing.three, alignSelf: 'flex-start' },
  buttonTextSmall: { fontSize: 15 },
  danger: { backgroundColor: Colors.warn },
  soft: { backgroundColor: Colors.raised },
  input: { minHeight: 52, borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.card, paddingHorizontal: Spacing.three, backgroundColor: Colors.surface, fontFamily: Fonts.text, fontSize: 17, color: Colors.ink },
  inputTall: { minHeight: 110, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top' },
  field: { gap: 6 },
  label: { fontFamily: Fonts.textMedium, fontSize: 15, color: Colors.ink },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.pill, backgroundColor: Colors.raised },
  tagFocus: { backgroundColor: Colors.tint },
  tagText: { fontFamily: Fonts.textBold, fontSize: 13, color: Colors.muted },
  tagFocusText: { color: Colors.warn },
  notice: { backgroundColor: Colors.tint, borderRadius: Radius.card, padding: Spacing.three },
  noticeText: { fontFamily: Fonts.text, fontSize: 16, lineHeight: 23, color: Colors.ink },
  fold: { borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.card, backgroundColor: Colors.surface, overflow: 'hidden' },
  foldHead: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  foldTitle: { flex: 1, fontFamily: Fonts.textBold, fontSize: 16, color: Colors.ink },
  foldMark: { fontFamily: Fonts.textBold, fontSize: 22, color: Colors.accentText },
  foldBody: { padding: Spacing.three, paddingTop: 0, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  check: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 44 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: Colors.accent, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  boxOn: { backgroundColor: Colors.accent },
  tick: { color: '#fff', fontSize: 15, lineHeight: 18, fontFamily: Fonts.textBold },
  checkText: { fontFamily: Fonts.text, fontSize: 16, color: Colors.ink, flexShrink: 1 },
  confirm: { gap: Spacing.two },
});
