import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { useAuth } from './auth';
import { supabase } from './supabase';

/** The signed-in person's own birth details: the one saved chart marked as theirs. */
export type BirthProfile = { id: string; name: string; birth_date: string; birth_time: string | null; time_unknown: boolean; place_name: string; latitude: number; longitude: number; timezone: string };
type Account = { self: BirthProfile | null; loading: boolean; reload: () => Promise<void> };
const AccountContext = createContext<Account>({ self: null, loading: true, reload: async () => {} });
export const useAccount = () => useContext(AccountContext);

const COLUMNS = 'id, name, birth_date, birth_time, time_unknown, place_name, latitude, longitude, timezone';

export function AccountProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [state, setState] = useState<{ self: BirthProfile | null; forUser: string | null }>({ self: null, forUser: null });
  const reload = useCallback(async () => {
    if (!userId) { setState({ self: null, forUser: null }); return; }
    const { data } = await supabase.from('birth_profiles').select(COLUMNS).eq('is_self', true).maybeSingle();
    setState({ self: (data as BirthProfile | null) ?? null, forUser: userId });
  }, [userId]);
  useEffect(() => { reload(); }, [reload]);
  const loaded = state.forUser === userId;
  return <AccountContext.Provider value={{ self: loaded ? state.self : null, loading: Boolean(userId) && !loaded, reload }}>{children}</AccountContext.Provider>;
}
