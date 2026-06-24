'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { getActiveBabyCookieName } from './active-context';

/** Setzt das aktive Baby (Cookie) und aktualisiert die Ansicht. */
export async function setActiveBabyAction(babyId: string): Promise<void> {
  cookies().set(getActiveBabyCookieName(), babyId, {
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath('/', 'layout');
}
