import { de, type Messages } from './de';

export const SUPPORTED_LOCALES = ['de'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'de';

const dictionaries: Record<Locale, Messages> = {
  de,
};

export function isLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/** Liefert das Nachrichten-Dictionary für eine Locale (Fallback: Default). */
export function getMessages(locale: string = DEFAULT_LOCALE): Messages {
  return isLocale(locale) ? dictionaries[locale] : dictionaries[DEFAULT_LOCALE];
}

export type { Messages };
export { de };
