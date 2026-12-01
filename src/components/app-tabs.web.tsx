// The same five tabs for a browser, where the phone's own tab bar does not exist.
// Used when the app is opened with `npm run web` to look at screens without a phone.
import { Tabs } from 'expo-router/js-tabs';

import { Colors, Fonts } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { useInbox } from '@/lib/inbox';

export default function AppTabs() {
  const t = useT();
  const { unread } = useInbox();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: Colors.accent, tabBarInactiveTintColor: Colors.muted, tabBarLabelStyle: { fontFamily: Fonts.textMedium, fontSize: 13 }, tabBarIconStyle: { display: 'none' }, tabBarStyle: { backgroundColor: Colors.surface, borderTopColor: Colors.line } }}>
      <Tabs.Screen name="today" options={{ title: t("Today's vibe") }} />
      <Tabs.Screen name="match" options={{ title: t('Vibe match') }} />
      <Tabs.Screen name="chats" options={{ title: t('Chats'), tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined }} />
      <Tabs.Screen name="charts" options={{ title: t('My charts') }} />
      <Tabs.Screen name="profile" options={{ title: t('Profile') }} />
    </Tabs>
  );
}
