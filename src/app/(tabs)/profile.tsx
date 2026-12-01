import { useState } from 'react';

import { Body, Button, Card, ErrorText, Heading, Hint, Pills, Screen, Title } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { APP_LANGUAGES, useLanguage, useT } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { useSystem, type System } from '@/lib/system';

/** The member's settings on this device: language, astrology system, and signing out. */
export default function Profile() {
  const t = useT();
  const { session } = useAuth();
  const { self } = useAccount();
  const [language, setLanguage] = useLanguage();
  const [system, setSystem] = useSystem();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const systems: readonly (readonly [System, string])[] = [['western', t('Western')], ['vedic', t('Vedic')]];

  async function signOut() {
    setBusy(true); setError(null);
    const { error: failed } = await supabase.auth.signOut();
    setBusy(false);
    if (failed) setError(failed.message);
  }

  return (
    <Screen tabs>
      <Title>{self?.name ?? t('Profile')}</Title>
      <Hint>{session?.user.email}</Hint>
      <Card>
        <Heading>{t('Language')}</Heading>
        <Pills label={t('Language')} options={APP_LANGUAGES.map((l) => [l.code, l.native] as const)} value={language} onChange={setLanguage} />
      </Card>
      <Card>
        <Heading>{t('Astrology system')}</Heading>
        <Pills label={t('Astrology system')} options={systems} value={system} onChange={setSystem} />
        <Hint>{t('Western or Vedic first: switch at any time. Your charts, horoscope and vibe score follow.')}</Hint>
      </Card>
      <Card>
        <Body>Your Vibe match profile, photos, filters and family mode are on the website for now, with this same account.</Body>
      </Card>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Button kind="outline" label={t('Sign out')} onPress={signOut} busy={busy} />
    </Screen>
  );
}
