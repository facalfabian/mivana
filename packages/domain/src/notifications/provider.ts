/** Provider-Abstraktion für Benachrichtigungen (Web Push jetzt, Expo später). */

export interface NotificationPayload {
  /** Empfänger-Token (z. B. Web-Push-Subscription-JSON oder Expo-Token). */
  token: string;
  title: string;
  body: string;
  /** Optionale, NICHT sensible Zusatzdaten (keine Mengen/Gewichte). */
  data?: Record<string, string>;
}

export interface NotificationResult {
  ok: boolean;
  /** Provider-spezifische Kennung der Zustellung (falls vorhanden). */
  providerMessageId?: string;
  error?: string;
  /** True, wenn das Token dauerhaft ungültig ist (Abmeldung nötig). */
  tokenInvalid?: boolean;
}

export interface NotificationProvider {
  send(notification: NotificationPayload): Promise<NotificationResult>;
}

/** Maximale Zustellversuche, bevor ein Job als `failed` markiert wird. */
export const MAX_NOTIFICATION_ATTEMPTS = 3;

/** Entscheidet, ob ein Job nach einem Fehler erneut versucht werden darf. */
export function shouldRetry(attemptCount: number): boolean {
  return attemptCount < MAX_NOTIFICATION_ATTEMPTS;
}
