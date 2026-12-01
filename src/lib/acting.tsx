// Family help: a parent or sibling looking for matches on someone's behalf, with that person's say-so.
import { useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Body, Button, ErrorText, Loading, Row, Title } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

import { useAuth } from './auth';
import { useRemembered } from './cache';
import { useT } from './i18n';
import { useNav } from './nav';
import { supabase } from './supabase';

export type Helping = { person: string; name: string; paused: boolean; can_like: boolean; can_chat: boolean; [key: string]: any };
export type Family = { helpers: any[]; helping: Helping[]; invites: any[] };

/** Both sides of the signed-in person's family help: { helpers, helping, invites }. */
export function useFamily(userId: string | null) {
  return useRemembered<Family>(userId ? `family:${userId}` : null, async () => {
    const { data, error } = await supabase.rpc('my_family');
    if (error || !data) throw new Error('Your family help could not be loaded. Refresh the page to try again.');
    return data as Family;
  }, { maxAge: 30 * 1000 });
}

/**
 * Whose Vibe match this screen is showing. `userId` is the person being helped when acting, otherwise
 * the signed-in person; `base` goes in front of paths so they stay on the helped person's screens.
 * `state` is 'self' for the member's own screens, and for a helper 'loading', 'error', 'off' or 'on'.
 */
export function useActor() {
  const { session } = useAuth();
  const own = session?.user.id ?? '';
  const { person } = useLocalSearchParams<{ person?: string }>();
  const family = useFamily(person ? own : null);
  const link = person ? family.data?.helping.find((h) => h.person === person) ?? null : null;
  const state: 'self' | 'loading' | 'error' | 'off' | 'on' = !person ? 'self' : family.error ? 'error' : !family.data ? 'loading' : !link || link.paused ? 'off' : 'on';
  return { own, userId: person ?? own, acting: state === 'on' ? link : null, link, base: person ? `/family/${person}` : '', state, error: family.error };
}

/** Wraps the screens a helper uses for someone else. Checks the help is still on, and says clearly whose screens these are. */
export function Acting({ children }: { children: ReactNode }) {
  const t = useT();
  const nav = useNav();
  const actor = useActor();
  if (actor.state === 'self') return <>{children}</>;
  if (actor.state === 'error') return <ErrorText>{t(actor.error ?? '')}</ErrorText>;
  if (actor.state === 'loading') return <Loading label={t('Loading…')} />;
  if (actor.state === 'off') {
    return (
      <>
        <Title>{t('You cannot help with this profile right now')}</Title>
        <Body>{actor.link ? t('{0} has paused your help. They can turn it back on at any time.', [actor.link.name]) : t('The person may have ended the help, or the link is wrong.')}</Body>
        <Button label={t('Back to family')} onPress={() => nav.replace('/family')} />
      </>
    );
  }
  const link = actor.acting!;
  return (
    <>
      <View style={styles.bar} accessibilityRole="summary">
        <Text style={styles.barText}>{t('You are helping {0}. They can see what you do here.', [link.name])}</Text>
        <Row>
          <Button small kind="soft" label={t('Vibe match')} onPress={() => nav.replace(`${actor.base}/discover`)} />
          {link.can_chat ? <Button small kind="soft" label={t('Chats')} onPress={() => nav.replace(`${actor.base}/chats`)} /> : null}
          <Button small kind="outline" label={t('Stop')} onPress={() => nav.replace('/family')} />
        </Row>
      </View>
      {children}
    </>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: Colors.tint, borderRadius: Radius.card, padding: Spacing.three, gap: Spacing.two },
  barText: { fontFamily: Fonts.textBold, fontSize: 15, lineHeight: 21, color: Colors.ink },
});
