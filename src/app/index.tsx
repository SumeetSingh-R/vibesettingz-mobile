import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BirthForm, type BirthValues } from '@/components/birth-form';
import { ChartView } from '@/components/chart-view';
import { Select } from '@/components/form';

import { HoroscopeReader } from '@/components/horoscope-reader';
import { Body, Button, Heading, Hint, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { api } from '@/lib/api';
import { APP_LANGUAGES, useLanguage, useT } from '@/lib/i18n';
import { write } from '@/lib/storage';
import { useSystem } from '@/lib/system';

/** What a visitor sees before signing in: what the app is, and today's horoscope, which needs no account. */
export default function Welcome() {
  const t = useT();
  const router = useRouter();
  const [system] = useSystem();
  const western = system === 'western';
  const [language, setLanguage] = useLanguage();
  const [preview, setPreview] = useState<any | null>(null);
  const join = () => router.push({ pathname: '/sign-in', params: { mode: 'sign-up' } });
  /** Draw a chart without an account. Nothing is saved; the details are kept on the phone to fill in the joining form. */
  async function makeChart(values: BirthValues) {
    const data = await api<{ chart: any }>('/api/chart/preview', { method: 'POST', body: { date: values.date, time: values.time, timezone: values.place.timezone, latitude: values.place.latitude, longitude: values.place.longitude } });
    write('pending.birth', JSON.stringify(values));
    setPreview(data.chart);
  }
  return (
    <Screen>
      <View style={styles.brand}>
        <Image source={require('@/assets/images/logo-symbol.png')} style={styles.symbol} contentFit="contain" accessible={false} />
        <Image source={require('@/assets/images/logo-wordmark.png')} style={styles.wordmark} contentFit="contain" accessibilityLabel="vibesettinz" />
      </View>
      <Title>{western ? t('Read your birth chart. Meet people who fit it.') : t('Read your kundli. Meet people who fit it.')}</Title>
      <Body>{western
        ? t('vibesettinz draws your birth chart, explains it in plain words, and shows you people whose charts fit yours.')
        : t('vibesettinz draws your kundli, explains it in plain words, and shows you people whose charts fit yours.')}</Body>
      <View style={styles.actions}>
        <Button label={t('Get started free')} onPress={join} />
        <Button kind="outline" label={t('Sign in')} onPress={() => router.push('/sign-in')} />
      </View>
      <Hint>{t('Free to use')} · {t('Every photo checked by a person')} · {t('Birth details never shown to others')}</Hint>
      <View style={styles.section}>
        <Heading>{t("Today's horoscope, by sign")}</Heading>
        <Hint>{t('A general reading for each sign.')} {t('With a profile, your day is read from your own chart instead.')}</Hint>
        <HoroscopeReader />
      </View>
      <View style={styles.section}>
        <Heading>{t('Try it first: draw a chart')}</Heading>
        <Hint>{t('Just looking? Nothing is saved until you create an account.')}</Hint>
        <BirthForm kind="quick" submitLabel={t('Draw my chart')} onSubmit={makeChart} />
        {preview ? (
          <>
            <ChartView chart={preview} />
            <Hint>{t('Save it to get it explained in plain words and to ask it questions.')}</Hint>
            <Button label={t('Create a free account')} onPress={join} />
          </>
        ) : null}
      </View>
      <Select label={t('Language')} empty={false} options={APP_LANGUAGES.map((l) => [l.code, l.native] as const)} value={language} onChange={(code) => { if (code) setLanguage(code); }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginBottom: Spacing.two },
  symbol: { width: 44, height: 50 },
  wordmark: { width: 150, height: 24 },
  actions: { gap: Spacing.two },
  section: { gap: Spacing.two, marginTop: Spacing.four },
});
