// The app's words. English text is the key, exactly as on the website, so the two share translations.
// Hindi, Hinglish and the starter sets for six world languages ship with the app (src/shared/seed);
// a line that has no translation yet reads in English.
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { LANGUAGES, languageOf } from '@/shared/languages.mjs';
import es from '@/shared/seed/es.mjs';
import fr from '@/shared/seed/fr.mjs';
import hg from '@/shared/seed/hg.mjs';
import hi from '@/shared/seed/hi.mjs';
import ja from '@/shared/seed/ja.mjs';
import ko from '@/shared/seed/ko.mjs';
import pt from '@/shared/seed/pt.mjs';
import ru from '@/shared/seed/ru.mjs';

import { read, write } from './storage';

type Vars = Record<string, string | number> | (string | number)[];
type Translate = (text: string, vars?: Vars) => string;
const WORDS: Record<string, Record<string, string>> = { es, fr, hg, hi, ja, ko, pt, ru };
/** The languages the app can show today: English and the ones whose words ship with it. */
export const APP_LANGUAGES = LANGUAGES.filter((l: { code: string }) => l.code === 'en' || l.code in WORDS) as { code: string; native: string; name: string; locale: string }[];
const KEY = 'reading.language';

const fill = (text: string, vars?: Vars) => (vars ? text.replace(/\{(\w+)\}/g, (m, k) => String((vars as any)[k] ?? m)) : text);

const LanguageContext = createContext<{ language: string; setLanguage: (code: string) => void; t: Translate }>({ language: 'en', setLanguage: () => {}, t: fill });
/** [language, setLanguage] */
export const useLanguage = () => { const c = useContext(LanguageContext); return [c.language, c.setLanguage] as const; };
/** t(text, vars): the text in the chosen language. `vars` fills {0} or {name} placeholders. */
export const useT = () => useContext(LanguageContext).t;

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setState] = useState<string>(() => { const saved = languageOf(read(KEY)); return saved === 'en' || saved in WORDS ? saved : 'en'; });
  const setLanguage = useCallback((code: string) => { write(KEY, code); setState(code); }, []);
  const t = useMemo<Translate>(() => { const words = WORDS[language]; return (text, vars) => fill(words?.[text] ?? text, vars); }, [language]);
  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>;
}
