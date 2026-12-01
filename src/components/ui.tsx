// The few building blocks every screen is made of.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Gradients, MaxContentWidth, Radius, Spacing } from '@/constants/theme';

/** A page: the soft wash at the top, content that scrolls, kept to a readable width on tablets. */
export function Screen({ children, tabs = false }: { children: ReactNode; tabs?: boolean }) {
  return (
    <View style={styles.screen}>
      <LinearGradient colors={[Colors.wash, Colors.bg]} style={styles.wash} />
      <SafeAreaView style={styles.safe} edges={tabs ? ['top'] : ['top', 'bottom']}>
        <ScrollView contentContainerStyle={[styles.content, tabs && styles.contentTabs]} keyboardShouldPersistTaps="handled">
          <View style={styles.column}>{children}</View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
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

type ButtonProps = { label: string; onPress: () => void; kind?: 'primary' | 'outline' | 'link'; busy?: boolean; disabled?: boolean };
export function Button({ label, onPress, kind = 'primary', busy = false, disabled = false }: ButtonProps) {
  const off = disabled || busy;
  if (kind === 'link') {
    return <Pressable accessibilityRole="button" onPress={onPress} disabled={off} hitSlop={8} style={styles.linkButton}><Text style={styles.linkText}>{label}</Text></Pressable>;
  }
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: off, busy }} onPress={onPress} disabled={off} style={({ pressed }) => [styles.button, kind === 'outline' && styles.outline, (pressed || off) && styles.dim]}>
      {kind === 'primary' ? <LinearGradient colors={Gradients.button} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
      {busy ? <ActivityIndicator color={kind === 'primary' ? '#fff' : Colors.accent} /> : <Text style={[styles.buttonText, kind === 'outline' && styles.outlineText]}>{label}</Text>}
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
});
