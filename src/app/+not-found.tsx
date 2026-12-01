import { Link } from 'expo-router';

import { Body, Screen, Title } from '@/components/ui';
import { useT } from '@/lib/i18n';

export default function NotFound() {
  const t = useT();
  return (
    <Screen>
      <Title>{t('Page not found')}</Title>
      <Link href="/"><Body>{t('Go to the home page')}</Body></Link>
    </Screen>
  );
}
