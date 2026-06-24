'use client';

import { useEffect, useState } from 'react';

/** Schaltet zwischen Light/Dark um und merkt sich die Wahl. */
export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  function toggle() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      // localStorage kann blockiert sein – Theme bleibt für die Session aktiv.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn-secondary min-h-10 px-3 text-sm"
      aria-label={isDark ? 'Zu hellem Design wechseln' : 'Zu dunklem Design wechseln'}
    >
      {isDark ? 'Hell' : 'Dunkel'}
    </button>
  );
}
