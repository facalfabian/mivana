'use client';

import { useEffect, useState } from 'react';
import { registerDeviceAction } from '@/server/notification-actions';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

type Status = 'idle' | 'unsupported' | 'enabled' | 'denied' | 'working' | 'error';

export function PushManager() {
  const [status, setStatus] = useState<Status>('idle');
  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setStatus('unsupported');
      return;
    }
    if (Notification.permission === 'denied') setStatus('denied');
  }, []);

  async function enable() {
    if (!vapidKey) {
      setStatus('error');
      return;
    }
    setStatus('working');
    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setStatus('denied');
        return;
      }
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
      });
      const result = await registerDeviceAction(JSON.stringify(subscription));
      setStatus(result.ok ? 'enabled' : 'error');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'unsupported') {
    return (
      <p className="text-sm text-content-muted">
        Dein Browser unterstützt keine Web-Benachrichtigungen.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {status === 'enabled' ? (
        <p className="text-sm text-primary">Benachrichtigungen sind auf diesem Gerät aktiv.</p>
      ) : (
        <button type="button" className="btn-primary self-start" onClick={enable} disabled={status === 'working'}>
          {status === 'working' ? 'Wird aktiviert …' : 'Benachrichtigungen aktivieren'}
        </button>
      )}
      {status === 'denied' && (
        <p className="text-sm text-content-muted">
          Benachrichtigungen sind im Browser blockiert. Du kannst sie in den Browser-Einstellungen
          wieder erlauben.
        </p>
      )}
      {status === 'error' && (
        <p className="text-sm text-danger">
          Aktivierung nicht möglich. Bitte prüfe, ob ein VAPID-Schlüssel konfiguriert ist.
        </p>
      )}
    </div>
  );
}
