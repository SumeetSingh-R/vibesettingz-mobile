import { Body, Card, Hint, Screen, Title } from './ui';
import { useT } from '@/lib/i18n';

/** A tab whose screen is not built yet. It says so plainly and names what will be here. */
export function ComingNext({ title, what }: { title: string; what: string }) {
  const t = useT();
  return (
    <Screen tabs>
      <Title>{t(title)}</Title>
      <Card>
        <Body>{what}</Body>
        <Hint>This screen is not built yet. Until it is, it works on the website with the same account.</Hint>
      </Card>
    </Screen>
  );
}
