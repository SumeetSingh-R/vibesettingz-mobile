import { NotoSansSymbols_500Medium } from '@expo-google-fonts/noto-sans-symbols';
import { Mukta_400Regular, Mukta_500Medium, Mukta_700Bold } from '@expo-google-fonts/mukta';
import { Quicksand_600SemiBold } from '@expo-google-fonts/quicksand';
import { useFonts } from 'expo-font';
import * as Linking from 'expo-linking';
import { Stack, usePathname, useRouter, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AccountProvider, useAccount } from '@/lib/account';
import { useFamily } from '@/lib/acting';
import { AuthProvider, useAuth } from '@/lib/auth';
import { LanguageProvider } from '@/lib/i18n';
import { InboxProvider } from '@/lib/inbox';
import { read, write } from '@/lib/storage';
import { SystemProvider } from '@/lib/system';

SplashScreen.preventAutoHideAsync();

const LINK = /^\/(m|f)\/[a-z0-9]+$/i;

/** Members' screens for the signed in, the welcome and sign-in screens for everyone else. */
function Screens({ fontsReady }: { fontsReady: boolean }) {
  const { session, loading } = useAuth();
  const account = useAccount();
  const signedIn = Boolean(session);
  const hasSelf = signedIn && Boolean(account.self);
  // Someone who only helps a family member has no birth details of their own: they start on Family.
  const family = useFamily(signedIn && !account.loading && !account.self ? session!.user.id : null);
  const helper = Boolean(family.data?.helping.length);
  const settling = signedIn && !account.loading && !account.self && !family.data && !family.error;
  // Wait for the fonts, the saved sign-in and, for a member, whether their birth details are in.
  const ready = fontsReady && !loading && !account.loading && !settling;
  // The splash screen stays up until then.
  useEffect(() => { if (ready) SplashScreen.hideAsync(); }, [ready]);

  const router = useRouter();
  const pathname = usePathname();
  // An invite link opened before signing in or joining is kept, and opened once the person is in.
  const opened = Linking.useLinkingURL();
  useEffect(() => {
    const path = opened ? `/${Linking.parse(opened).path ?? ''}`.replace(/\/+$/, '') : '';
    if (LINK.test(path) && !signedIn) write('pending.link', path);
  }, [opened, signedIn]);
  useEffect(() => {
    if (!ready || !signedIn) return;
    const start = ['/', '/welcome', '/sign-in'].includes(pathname);
    const pending = read('pending.link');
    if (pending && (hasSelf || pending.startsWith('/f/'))) { write('pending.link', ''); router.replace(pending as Href); return; }
    // Someone who has just signed in or finished joining starts on their day; a helper, on Family.
    if (hasSelf) { if (start) router.replace('/today'); return; }
    // No birth details yet: only joining, family help and invite links are open. Anywhere else leads back to them.
    if (!/^\/(welcome|family|f\/|m\/)/.test(pathname)) router.replace((helper ? '/family' : '/welcome') as Href);
  }, [ready, signedIn, hasSelf, helper, pathname, router]);

  if (!ready) return null;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={hasSelf}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      {/* Signed in, but no birth details yet: the last step of joining. */}
      <Stack.Protected guard={signedIn && !hasSelf}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(member)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Quicksand_600SemiBold, Mukta_400Regular, Mukta_500Medium, Mukta_700Bold, NotoSansSymbols_500Medium });
  return (
    <AuthProvider>
      <AccountProvider>
        <LanguageProvider>
          <SystemProvider>
            <StatusBar style="dark" />
            <InboxProvider><Screens fontsReady={loaded || Boolean(error)} /></InboxProvider>
          </SystemProvider>
        </LanguageProvider>
      </AccountProvider>
    </AuthProvider>
  );
}
