// "Western first" or "Vedic first", the same choice the website makes: Vedic where the device is
// set to India's time zone, Western everywhere else, and switchable at any time.
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

import { read, write } from './storage';

export type System = 'western' | 'vedic';
const KEY = 'astro.system';

export function regionSystem(): System {
  try { return /^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? 'vedic' : 'western'; } catch { return 'western'; }
}
const SystemContext = createContext<{ system: System; setSystem: (next: System) => void }>({ system: 'western', setSystem: () => {} });
/** [system, setSystem] */
export const useSystem = () => { const c = useContext(SystemContext); return [c.system, c.setSystem] as const; };

export function SystemProvider({ children }: { children: ReactNode }) {
  const [system, setState] = useState<System>(() => { const saved = read(KEY); return saved === 'western' || saved === 'vedic' ? saved : regionSystem(); });
  const setSystem = useCallback((next: System) => { write(KEY, next); setState(next); }, []);
  return <SystemContext.Provider value={{ system, setSystem }}>{children}</SystemContext.Provider>;
}
