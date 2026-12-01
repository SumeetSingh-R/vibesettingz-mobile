// "Western first" or "Vedic first", the same choice the website makes: Vedic where the device is
// set to India's time zone, Western everywhere else, and switchable at any time.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { useAuth } from './auth';
import { read, write } from './storage';
import { supabase } from './supabase';

export type System = 'western' | 'vedic';
const KEY = 'astro.system';

export function regionSystem(): System {
  try { return /^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? 'vedic' : 'western'; } catch { return 'western'; }
}
const SystemContext = createContext<{ system: System; setSystem: (next: System) => void }>({ system: 'western', setSystem: () => {} });
/** [system, setSystem] */
export const useSystem = () => { const c = useContext(SystemContext); return [c.system, c.setSystem] as const; };

export function SystemProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [system, setState] = useState<System>(() => { const saved = read(KEY); return saved === 'western' || saved === 'vedic' ? saved : regionSystem(); });
  // Signed in, the choice lives with the account, so it is the same in the app and on the website.
  useEffect(() => {
    if (!userId) return undefined;
    let live = true;
    supabase.from('profiles').select('system').eq('id', userId).maybeSingle().then(({ data }) => {
      const saved = (data as { system?: string } | null)?.system;
      if (!live || (saved !== 'western' && saved !== 'vedic')) return;
      write(KEY, saved); setState(saved);
    });
    return () => { live = false; };
  }, [userId]);
  const setSystem = useCallback((next: System) => {
    write(KEY, next); setState(next);
    if (userId) supabase.from('profiles').update({ system: next }).eq('id', userId).then(() => {});
  }, [userId]);
  return <SystemContext.Provider value={{ system, setSystem }}>{children}</SystemContext.Provider>;
}
