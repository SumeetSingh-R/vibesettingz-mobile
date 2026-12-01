import { Mukta_400Regular, Mukta_500Medium, Mukta_700Bold } from '@expo-google-fonts/mukta';
import { Quicksand_600SemiBold } from '@expo-google-fonts/quicksand';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AccountProvider } from '@/lib/account';
import { AuthProvider, useAuth } from '@/lib/auth';
import { LanguageProvider } from '@/lib/i18n';
import { SystemProvider } from '@/lib/system';

SplashScreen.preventAutoHideAsync();

/** Members' screens for the signed in, the welcome and sign-in screens for everyone else. */
function Screens({ fontsReady }: { fontsReady: boolean }) {
  const { session, loading } = useAuth();
  const ready = fontsReady && !loading;
  // The splash screen stays up until the fonts are in and the saved sign-in has been read.
  useEffect(() => { if (ready) SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;
  const signedIn = Boolean(session);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Quicksand_600SemiBold, Mukta_400Regular, Mukta_500Medium, Mukta_700Bold });
  return (
    <AuthProvider>
      <AccountProvider>
        <LanguageProvider>
          <SystemProvider>
            <StatusBar style="dark" />
            <Screens fontsReady={loaded || Boolean(error)} />
          </SystemProvider>
        </LanguageProvider>
      </AccountProvider>
    </AuthProvider>
  );
}
