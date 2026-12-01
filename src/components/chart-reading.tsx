import { useState } from 'react';
import { View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { api } from '@/lib/api';
import { useRemembered } from '@/lib/cache';
import { useLanguage, useT } from '@/lib/i18n';

import { Body, Button, Card, ErrorText, Heading, Hint, Loading, Notice, Pills } from './ui';

const AREA_LABELS: Record<string, string> = { nature: 'Nature', career: 'Work', money: 'Money', relationships: 'Marriage', family: 'Family', wellbeing: 'Wellbeing', now: 'Right now' };

/** The chart explained for someone who doesn't read charts: a summary, then one area of life at a time. */
export function ChartReading({ profileId }: { profileId: string }) {
  const [language] = useLanguage();
  const t = useT();
  const [picked, setPicked] = useState<string | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);
  // Written once per chart and language, so it is remembered; a stand-in reading is retried soon.
  const { data: reading, error } = useRemembered<any>(
    `reading:${profileId}:${language}`,
    () => api('/api/reading', { method: 'POST', auth: true, body: { birthProfileId: profileId, language } }).then((d) => d.reading),
    { maxAge: (r) => (r.source === 'ai' ? 30 * 24 * 3600 * 1000 : 2 * 60 * 1000) },
  );
  const shown = reading?.language ?? language;
  const area = reading ? (reading.areas.find((a: any) => a.key === picked) ?? reading.areas[0]) : null;
  return (
    <View style={{ gap: Spacing.two }}>
      <Heading>{t('In plain words')}</Heading>
      {error ? <ErrorText>{t(error)}</ErrorText> : null}
      {!reading && !error ? <Loading label={t('Writing the reading for this chart…')} /> : null}
      {reading ? (
        <>
          {reading.source === 'rules' ? (
            <Notice>{shown !== language ? t('This reading could not be written in your language just now, so it is shown in English.') : t('A shorter reading is shown because the full one could not be written just now.')}</Notice>
          ) : null}
          <Body>{reading.summary}</Body>
          <Pills label={t('Area of life')} options={reading.areas.map((a: any) => [a.key, t(AREA_LABELS[a.key] ?? a.key)] as const)} value={area?.key} onChange={(key: string) => { setPicked(key); setWhyOpen(false); }} />
          {area ? (
            <Card>
              <Body>{area.text}</Body>
              {area.why ? <Button kind="link" label={whyOpen ? t('Hide the reason') : t('Why we say this')} onPress={() => setWhyOpen(!whyOpen)} /> : null}
              {area.why && whyOpen ? <Hint>{area.why}</Hint> : null}
            </Card>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
