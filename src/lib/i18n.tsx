// The app's words. English text is the key, exactly as on the website, so the two share translations.
// Hinglish, Hindi and starter sets for six world languages ship with the app (src/shared/i18n/seed), so
// those read at once; the full set of words for any of the 17 languages comes from the website's
// /api/i18n and is kept on the phone. A line with no translation yet reads in English.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { LANGUAGES, isEnglishBased, languageInfo, languageOf } from '@/shared/config/languages.mjs';
import es from '@/shared/i18n/seed/es.mjs';
import fr from '@/shared/i18n/seed/fr.mjs';
import hg from '@/shared/i18n/seed/hg.mjs';
import hi from '@/shared/i18n/seed/hi.mjs';
import ja from '@/shared/i18n/seed/ja.mjs';
import ko from '@/shared/i18n/seed/ko.mjs';
import pt from '@/shared/i18n/seed/pt.mjs';
import ru from '@/shared/i18n/seed/ru.mjs';
import { CATALOG_VERSION } from '@/shared/i18n/version.mjs';
import { setLocale } from '@/shared/web/src/lib/format.js';

import { useAuth } from './auth';
import { SITE_URL } from './config';
import { read, write } from './storage';
import { supabase } from './supabase';

type Vars = Record<string, string | number> | (string | number)[];
type Translate = (text: string, vars?: Vars) => string;
type Words = Record<string, string>;
const BUNDLED: Record<string, Words> = { es, fr, hg, hi, ja, ko, pt, ru };
/** Every language the app can be read in, each under its own name. */
export const APP_LANGUAGES = LANGUAGES as { code: string; native: string; name: string; locale: string }[];
const KEY = 'reading.language';
const dictKey = (language: string) => `i18n.${language}`;

const fill = (text: string, vars?: Vars) => (vars ? text.replace(/\{(\w+)\}/g, (m, k) => String((vars as any)[k] ?? m)) : text);
/** The words kept on this phone for a language, if they are for the website's current set. */
function kept(language: string): { complete: boolean; strings: Words } | null {
  try { const d = JSON.parse(read(dictKey(language)) ?? 'null'); return d?.v === CATALOG_VERSION ? d : null; } catch { return null; }
}

const LanguageContext = createContext<{ language: string; setLanguage: (code: string) => void; t: Translate }>({ language: 'en', setLanguage: () => {}, t: fill });
/** [language, setLanguage] */
export const useLanguage = () => { const c = useContext(LanguageContext); return [c.language, c.setLanguage] as const; };
/** t(text, vars): the text in the chosen language. `vars` fills {0} or {name} placeholders. */
export const useT = () => useContext(LanguageContext).t;

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [language, setState] = useState<string>(() => languageOf(read(KEY)));
  const [fetched, setFetched] = useState<{ language: string; strings: Words } | null>(null);

  // Signed in, the choice lives with the account, so it is the same in the app and on the website.
  useEffect(() => {
    if (!userId) return undefined;
    let live = true;
    supabase.from('profiles').select('language').eq('id', userId).maybeSingle().then(({ data }) => {
      const saved = (data as { language?: string } | null)?.language;
      if (live && saved) { write(KEY, languageOf(saved)); setState(languageOf(saved)); }
    });
    return () => { live = false; };
  }, [userId]);

  // The full set of words for the chosen language: from this phone if it has them, otherwise from the website.
  useEffect(() => {
    if (isEnglishBased(language)) return undefined;
    const have = kept(language);
    if (have) setFetched({ language, strings: have.strings });
    if (have?.complete) return undefined;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;
    const load = async () => {
      try {
        const res = await fetch(`${SITE_URL}/api/i18n?lang=${language}&v=${CATALOG_VERSION}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        if (!live) return;
        setFetched({ language, strings: data.strings });
        write(dictKey(language), JSON.stringify({ v: CATALOG_VERSION, complete: data.complete, strings: data.strings }));
        if (data.complete) return;
      } catch { /* try again below */ }
      // A language being translated for the first time arrives in parts: ask again for the rest.
      tries += 1;
      if (live && tries < 8) timer = setTimeout(load, 12000);
    };
    load();
    return () => { live = false; if (timer) clearTimeout(timer); };
  }, [language]);

  const setLanguage = useCallback((code: string) => {
    const next = languageOf(code);
    write(KEY, next); setState(next);
    if (userId) supabase.from('profiles').update({ language: next }).eq('id', userId).then(() => {});
  }, [userId]);

  const t = useMemo<Translate>(() => {
    // Dates and lists written by the shared chart code follow the chosen language too.
    setLocale(languageInfo(language)?.locale ?? 'en-GB');
    const bundled = BUNDLED[language];
    const full = fetched?.language === language ? fetched.strings : null;
    return (text, vars) => fill(full?.[text] ?? bundled?.[text] ?? text, vars);
  }, [language, fetched]);
  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>;
}
