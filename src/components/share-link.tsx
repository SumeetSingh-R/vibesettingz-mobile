import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Share, StyleSheet, Text } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

import { Button, ErrorText, Row } from './ui';

/** A link to pass on: shown in full, with a button to share it through any app and one to copy it. */
export function ShareLink({ link }: { link: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function copy() {
    try { await Clipboard.setStringAsync(link); setCopied(true); setError(null); } catch { setError(t('Copying did not work. Select the link and copy it yourself.')); }
  }
  async function share() { try { await Share.share({ message: link }); } catch { copy(); } }
  return (
    <>
      <Text selectable style={styles.link}>{link}</Text>
      <Row>
        <Button small label={t('Share')} onPress={share} />
        <Button small kind="outline" label={copied ? t('Link copied') : t('Copy the link')} onPress={copy} />
      </Row>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </>
  );
}

const styles = StyleSheet.create({
  link: { fontFamily: Fonts.textMedium, fontSize: 15, color: Colors.accentText, backgroundColor: Colors.raised, borderRadius: Radius.card, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, overflow: 'hidden' },
});
