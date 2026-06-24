import type { FeedType } from '@baby-food/database-types';

const feedTypeLabels: Record<FeedType, string> = {
  breast_milk: 'Muttermilch',
  formula: 'Formula',
  mixed: 'Mischmahlzeit',
  other: 'Andere',
};

export function feedTypeLabel(type: FeedType): string {
  return feedTypeLabels[type];
}

export function formatClock(dateIso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('de-DE', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(dateIso));
}

export function formatDate(dateIso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('de-DE', {
    timeZone,
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateIso));
}

export function formatWeekdayDate(dateIso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('de-DE', {
    timeZone,
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(new Date(dateIso));
}
