import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { clearCache } from './cache';
import { supabase } from './supabase';

type Auth = { session: Session | null; loading: boolean };
const AuthContext = createContext<Auth>({ session: null, loading: true });
export const useAuth = () => useContext(AuthContext);

/** Who is signed in on this device. `loading` is true only until the saved session has been read. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Auth>({ session: null, loading: true });
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, loading: false }));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      // What the app remembers belongs to one person: start clean when a different one signs in or out.
      setState((was) => { if (was.session?.user.id !== session?.user.id) clearCache(); return { session, loading: false }; });
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
