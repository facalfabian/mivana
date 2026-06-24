/**
 * Reine Logik rund um Einladungen. Die eigentliche Annahme erfolgt serverseitig
 * über eine SECURITY-DEFINER-RPC; diese Helfer sind für UI und Tests.
 */

/** Prüft, ob eine Einladung zum Zeitpunkt `now` abgelaufen ist. */
export function isInvitationExpired(expiresAt: string | Date, now: Date = new Date()): boolean {
  const expiry = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  return expiry.getTime() <= now.getTime();
}

/** Prüft, ob eine Einladung noch angenommen werden kann (nicht abgelaufen, nicht akzeptiert). */
export function isInvitationAcceptable(
  invitation: { expiresAt: string | Date; acceptedAt: string | Date | null },
  now: Date = new Date(),
): boolean {
  if (invitation.acceptedAt) return false;
  return !isInvitationExpired(invitation.expiresAt, now);
}
