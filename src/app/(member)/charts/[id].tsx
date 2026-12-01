import { useLocalSearchParams } from 'expo-router';

import { AskChart } from '@/components/ask-chart';
import { ChartReading } from '@/components/chart-reading';
import { ChartView } from '@/components/chart-view';
import { Back, ErrorText, Heading, Hint, Loading, Screen, Title } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { api } from '@/lib/api';
import { useRemembered } from '@/lib/cache';
import { useT } from '@/lib/i18n';
import { useSystem } from '@/lib/system';

/** One person's chart: the reading in plain words, the chart itself, and questions about it. */
export default function ChartPage() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { self } = useAccount();
  const [system] = useSystem();
  // A chart only changes when its birth details do, and editing those forgets it.
  const { data, error } = useRemembered<any>(`chart:${id}`, () => api('/api/chart', { method: 'POST', auth: true, body: { birthProfileId: id } }), { maxAge: 7 * 24 * 3600 * 1000 });
  const v = data?.chart.vedic;
  const w = data?.chart.western;
  const mine = self?.id === id;
  const sign = (name: string) => t(w.planets.find((p: any) => p.name === name).sign);
  return (
    <Screen>
      <Back label={t('My charts')} to="/charts" />
      {error ? <><Title>{t('Chart unavailable')}</Title><ErrorText>{t(error)}</ErrorText></> : null}
      {!data && !error ? <Loading label={t('Calculating the chart…')} /> : null}
      {data ? (
        <>
          <Title>{data.profile.name}</Title>
          <Hint>
            {system === 'western'
              ? `${w.ascendant ? `${t('{0} rising', [t(w.ascendant.sign)])}, ` : ''}${t('{0} Sun', [sign('Sun')])}, ${t('{0} Moon', [sign('Moon')])}`
              : `${v.lagna ? `${t('{0} rising', [t(v.lagna.rashi)])}, ` : ''}${t('{0} Moon', [t(v.moonSign)])}, ${t(v.dasha.moonNakshatra)}`}
          </Hint>
          <ChartReading profileId={id} />
          <Heading>{mine ? t('Your birth chart') : t("{0}'s birth chart", [data.profile.name])}</Heading>
          <Hint>{mine ? t('Tap any house to see what it stands for and how it looks for you right now.') : t('Tap any house to see what it stands for and how it looks for them right now.')}</Hint>
          <ChartView chart={data.chart} whose={mine ? 'your' : 'their'} />
          <AskChart profileId={id} />
        </>
      ) : null}
    </Screen>
  );
}
