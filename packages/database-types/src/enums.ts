/** Datenbank-Enums als TypeScript-Literal-Unions (Single Source). */

export const HOUSEHOLD_ROLES = ['owner', 'caregiver', 'viewer'] as const;
export type HouseholdRole = (typeof HOUSEHOLD_ROLES)[number];

export const INVITATION_STATUSES = ['pending', 'accepted', 'revoked', 'expired'] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const FEED_TYPES = ['breast_milk', 'formula', 'mixed', 'other'] as const;
export type FeedType = (typeof FEED_TYPES)[number];

export const SCHEDULE_MODES = ['interval', 'fixed_times', 'manual'] as const;
export type ScheduleMode = (typeof SCHEDULE_MODES)[number];

export const SCHEDULE_ANCHORS = ['last_feeding', 'planned_time'] as const;
export type ScheduleAnchor = (typeof SCHEDULE_ANCHORS)[number];

export const MANUAL_PLAN_STATUSES = ['planned', 'completed', 'skipped', 'cancelled'] as const;
export type ManualPlanStatus = (typeof MANUAL_PLAN_STATUSES)[number];

export const DEVICE_PLATFORMS = ['web', 'ios', 'android'] as const;
export type DevicePlatform = (typeof DEVICE_PLATFORMS)[number];

export const NOTIFICATION_JOB_STATUSES = [
  'pending',
  'processing',
  'sent',
  'cancelled',
  'failed',
] as const;
export type NotificationJobStatus = (typeof NOTIFICATION_JOB_STATUSES)[number];

export const BILLING_PROVIDERS = ['stripe', 'apple', 'google', 'revenuecat'] as const;
export type BillingProvider = (typeof BILLING_PROVIDERS)[number];

export const BILLING_STATUSES = [
  'active',
  'trialing',
  'past_due',
  'cancelled',
  'expired',
] as const;
export type BillingStatus = (typeof BILLING_STATUSES)[number];

export const SEX_AT_BIRTH_VALUES = ['female', 'male', 'intersex', 'unspecified'] as const;
export type SexAtBirth = (typeof SEX_AT_BIRTH_VALUES)[number];

export const MEASUREMENT_CONTEXTS = [
  'birth',
  'home',
  'pediatrician',
  'midwife',
  'hospital',
  'other',
] as const;
export type MeasurementContext = (typeof MEASUREMENT_CONTEXTS)[number];
