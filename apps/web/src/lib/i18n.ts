import { getMessages, DEFAULT_LOCALE, type Locale } from '@baby-food/config/i18n';

/**
 * Zentrale Nachrichten für die Web-App. Aktuell nur Deutsch; die Struktur
 * erlaubt später ein Umschalten der Locale ohne Code-Umbau.
 */
export function getDictionary(locale: Locale = DEFAULT_LOCALE) {
  return getMessages(locale);
}

export const messages = getDictionary();
