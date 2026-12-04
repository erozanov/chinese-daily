import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { STRINGS, type StringKey } from './strings.ts';

export type Lang = 'en' | 'ru';

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
}

const LangContext = createContext<LangCtx>({ lang: 'en', setLang: () => undefined });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('app-lang') === 'ru' ? 'ru' : 'en'));

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('app-lang', l);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export function useLang(): LangCtx {
  return useContext(LangContext);
}

/** Returns the UI string for the current language. */
export function useT(): (key: StringKey) => string {
  const { lang } = useLang();
  return (key) => STRINGS[key][lang];
}

/** Picks localized content field with fallback to the other language. */
export function pick(lang: Lang, en: string | null | undefined, ru: string | null | undefined): string {
  return (lang === 'ru' ? ru ?? en : en ?? ru) ?? '';
}
