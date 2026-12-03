"use client";

import { createContext, type ReactNode, useContext } from "react";
import { DICTIONARIES } from "./content";
import {
  DEFAULT_LOCALE,
  type Dictionary,
  LOCALE_TAGS,
  type Locale,
} from "./types";

interface LocaleContextValue {
  locale: Locale;
  dict: Dictionary;
}

const VALUE: LocaleContextValue = {
  locale: DEFAULT_LOCALE,
  dict: DICTIONARIES[DEFAULT_LOCALE],
};

const LocaleContext = createContext<LocaleContextValue>(VALUE);

export function LocaleProvider({ children }: { children: ReactNode }) {
  return (
    <LocaleContext.Provider value={VALUE}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}

export { LOCALE_TAGS };
