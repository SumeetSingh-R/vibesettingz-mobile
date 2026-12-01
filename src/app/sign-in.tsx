import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Body, Button, ErrorText, Hint, Screen, Title } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { SITE_URL } from '@/lib/config';
import { useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

/** Sign in, or create an account, with an email address and a password. The same account works on the website. */
export default function SignIn() {
  const t = useT();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>(params.mode === 'sign-up' ? 'sign-up' : 'sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const creating = mode === 'sign-up';

  async function submit() {
    setError(null); setNotice(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError(t('Enter your email address.')); return; }
    if (password.length < 8) { setError(t('Use a password of at least 8 characters.')); return; }
    setBusy(true);
    const { data, error: failed } = creating
      ? await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: SITE_URL } })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (failed) { setError(failed.message); return; }
    // A new account may need its email confirmed first; once signed in, the app moves on by itself.
    if (creating && !data.session) setNotice(t('Check your email to confirm your address, then sign in.'));
  }

  return (
    <Screen>
      <Button kind="link" label={t('Back')} onPress={() => router.back()} />
      <Title>{creating ? t('Create your account') : t('Welcome back')}</Title>
      <Body>{creating ? t('One account for your charts, your daily reading and Vibe match.') : t('Sign in to see your day and your matches.')}</Body>
      <View style={styles.form}>
        <View style={styles.field}>
          <Text style={styles.label}>{t('Email')}</Text>
          <TextInput value={email} onChangeText={setEmail} style={styles.input} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" accessibilityLabel={t('Email')} />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>{t('Password')}</Text>
          <TextInput value={password} onChangeText={setPassword} style={styles.input} secureTextEntry textContentType={creating ? 'newPassword' : 'password'} autoComplete={creating ? 'new-password' : 'current-password'} accessibilityLabel={t('Password')} onSubmitEditing={submit} />
        </View>
        {error ? <ErrorText>{error}</ErrorText> : null}
        {notice ? <Body>{notice}</Body> : null}
        <Button label={creating ? t('Create account') : t('Sign in')} onPress={submit} busy={busy} />
        <Button kind="link" label={creating ? t('I already have an account') : t('Create an account instead')} onPress={() => { setMode(creating ? 'sign-in' : 'sign-up'); setError(null); setNotice(null); }} />
      </View>
      <Hint>
        {t('By continuing you agree to the Terms and the Privacy Policy.')}{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/terms`)}>{t('Terms')}</Text>{' · '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/privacy`)}>{t('Privacy')}</Text>
      </Hint>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.three, marginTop: Spacing.two },
  field: { gap: 6 },
  label: { fontFamily: Fonts.textMedium, fontSize: 15, color: Colors.ink },
  input: { minHeight: 52, borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.card, paddingHorizontal: Spacing.three, backgroundColor: Colors.surface, fontFamily: Fonts.text, fontSize: 17, color: Colors.ink },
  link: { color: Colors.accentText, textDecorationLine: 'underline', fontFamily: Fonts.textBold },
});
