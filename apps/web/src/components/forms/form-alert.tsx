/** Zugängliche, ruhige Hinweis-/Fehleranzeige für Formulare. */
export function FormAlert({
  message,
  tone = 'error',
}: {
  message?: string;
  tone?: 'error' | 'success';
}) {
  if (!message) return null;
  const styles =
    tone === 'error'
      ? 'border-danger/30 bg-danger/10 text-danger'
      : 'border-primary/30 bg-primary/10 text-content';
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-md border px-4 py-3 text-sm ${styles}`}
    >
      {message}
    </p>
  );
}
