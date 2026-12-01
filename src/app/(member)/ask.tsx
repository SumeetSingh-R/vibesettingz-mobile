import { useRef } from 'react';

import { AskChart } from '@/components/ask-chart';
import { Back, Loading, Screen, type ScrollRef } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { useT } from '@/lib/i18n';

/** Questions about the member's own chart, as a screen of its own. */
export default function Ask() {
  const t = useT();
  const { self } = useAccount();
  const scroll = useRef<ScrollRef>(null);
  return (
    <Screen scrollRef={scroll}>
      <Back label={t("Today's vibe")} to="/today" />
      {self ? <AskChart profileId={self.id} title={t('Ask your chart')} page onAsked={() => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80)} /> : <Loading label={t('Loading your profile…')} />}
    </Screen>
  );
}
