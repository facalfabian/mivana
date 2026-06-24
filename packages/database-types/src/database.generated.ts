/**
 * Datenbank-Typen im Supabase-Format.
 *
 * Hinweis: Diese Datei ist handgepflegt und spiegelt das Schema aus
 * `supabase/migrations`. Sobald die lokale Supabase-Instanz läuft, kann sie per
 * `pnpm --filter @baby-food/database-types gen` neu generiert werden.
 *
 * Wichtig: Row/Insert/Update werden als eigenständige Typen definiert (kein
 * tiefes Self-Referencing über `Database[...]`), damit der supabase-js
 * `GenericSchema`-Constraint sauber aufgelöst wird.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Timestamp = string;
type Uuid = string;

// --- profiles ---
interface ProfilesRow {
  id: Uuid;
  display_name: string | null;
  locale: string;
  onboarding_completed_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}
interface ProfilesInsert {
  id: Uuid;
  display_name?: string | null;
  locale?: string;
  onboarding_completed_at?: Timestamp | null;
  created_at?: Timestamp;
  updated_at?: Timestamp;
}

// --- households ---
interface HouseholdsRow {
  id: Uuid;
  name: string;
  created_by: Uuid;
  created_at: Timestamp;
  updated_at: Timestamp;
}
interface HouseholdsInsert {
  id?: Uuid;
  name: string;
  created_by: Uuid;
  created_at?: Timestamp;
  updated_at?: Timestamp;
}

// --- household_members ---
interface HouseholdMembersRow {
  id: Uuid;
  household_id: Uuid;
  user_id: Uuid;
  role: HouseholdRoleEnum;
  invitation_status: InvitationStatusEnum;
  created_at: Timestamp;
}
interface HouseholdMembersInsert {
  id?: Uuid;
  household_id: Uuid;
  user_id: Uuid;
  role?: HouseholdRoleEnum;
  invitation_status?: InvitationStatusEnum;
  created_at?: Timestamp;
}

// --- household_invitations ---
interface HouseholdInvitationsRow {
  id: Uuid;
  household_id: Uuid;
  email: string;
  role: HouseholdRoleEnum;
  token_hash: string;
  expires_at: Timestamp;
  accepted_at: Timestamp | null;
  invited_by: Uuid;
  created_at: Timestamp;
}
interface HouseholdInvitationsInsert {
  id?: Uuid;
  household_id: Uuid;
  email: string;
  role?: HouseholdRoleEnum;
  token_hash: string;
  expires_at: Timestamp;
  accepted_at?: Timestamp | null;
  invited_by: Uuid;
  created_at?: Timestamp;
}

// --- babies ---
interface BabiesRow {
  id: Uuid;
  household_id: Uuid;
  name: string;
  date_of_birth: string | null;
  sex_at_birth: SexAtBirthEnum;
  gestational_age_weeks: number | null;
  gestational_age_days: number | null;
  estimated_due_date: string | null;
  profile_image_url: string | null;
  target_daily_ml: number | null;
  timezone: string;
  is_active: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
}
interface BabiesInsert {
  id?: Uuid;
  household_id: Uuid;
  name: string;
  date_of_birth?: string | null;
  sex_at_birth?: SexAtBirthEnum;
  gestational_age_weeks?: number | null;
  gestational_age_days?: number | null;
  estimated_due_date?: string | null;
  profile_image_url?: string | null;
  target_daily_ml?: number | null;
  timezone?: string;
  is_active?: boolean;
  created_at?: Timestamp;
  updated_at?: Timestamp;
}

// --- feeding_entries ---
interface FeedingEntriesRow {
  id: Uuid;
  baby_id: Uuid;
  created_by: Uuid;
  occurred_at: Timestamp;
  amount_ml: number;
  feed_type: FeedTypeEnum;
  breast_milk_ml: number | null;
  formula_ml: number | null;
  note: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}
interface FeedingEntriesInsert {
  id?: Uuid;
  baby_id: Uuid;
  created_by: Uuid;
  occurred_at: Timestamp;
  amount_ml: number;
  feed_type: FeedTypeEnum;
  breast_milk_ml?: number | null;
  formula_ml?: number | null;
  note?: string | null;
  created_at?: Timestamp;
  updated_at?: Timestamp;
}

// --- feeding_schedules ---
interface FeedingSchedulesRow {
  id: Uuid;
  baby_id: Uuid;
  mode: ScheduleModeEnum;
  interval_minutes: number | null;
  interval_start_at: Timestamp | null;
  schedule_anchor: ScheduleAnchorEnum;
  reminder_minutes_before: number;
  reminder_enabled: boolean;
  active: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
}
interface FeedingSchedulesInsert {
  id?: Uuid;
  baby_id: Uuid;
  mode: ScheduleModeEnum;
  interval_minutes?: number | null;
  interval_start_at?: Timestamp | null;
  schedule_anchor?: ScheduleAnchorEnum;
  reminder_minutes_before?: number;
  reminder_enabled?: boolean;
  active?: boolean;
  created_at?: Timestamp;
  updated_at?: Timestamp;
}

// --- feeding_schedule_times ---
interface FeedingScheduleTimesRow {
  id: Uuid;
  feeding_schedule_id: Uuid;
  local_time: string;
  days_of_week: number[];
}
interface FeedingScheduleTimesInsert {
  id?: Uuid;
  feeding_schedule_id: Uuid;
  local_time: string;
  days_of_week: number[];
}

// --- manual_feeding_plans ---
interface ManualFeedingPlansRow {
  id: Uuid;
  baby_id: Uuid;
  planned_for: Timestamp;
  note: string | null;
  status: ManualPlanStatusEnum;
  created_by: Uuid;
  created_at: Timestamp;
}
interface ManualFeedingPlansInsert {
  id?: Uuid;
  baby_id: Uuid;
  planned_for: Timestamp;
  note?: string | null;
  status?: ManualPlanStatusEnum;
  created_by: Uuid;
  created_at?: Timestamp;
}

// --- growth_measurements ---
interface GrowthMeasurementsRow {
  id: Uuid;
  baby_id: Uuid;
  measured_on: string;
  weight_grams: number | null;
  length_millimeters: number | null;
  head_circumference_millimeters: number | null;
  measurement_context: MeasurementContextEnum;
  note: string | null;
  created_by: Uuid;
  created_at: Timestamp;
  updated_at: Timestamp;
}
interface GrowthMeasurementsInsert {
  id?: Uuid;
  baby_id: Uuid;
  measured_on: string;
  weight_grams?: number | null;
  length_millimeters?: number | null;
  head_circumference_millimeters?: number | null;
  measurement_context?: MeasurementContextEnum;
  note?: string | null;
  created_by: Uuid;
  created_at?: Timestamp;
  updated_at?: Timestamp;
}

// --- device_subscriptions ---
interface DeviceSubscriptionsRow {
  id: Uuid;
  user_id: Uuid;
  platform: DevicePlatformEnum;
  provider: string;
  push_token: string;
  notifications_enabled: boolean;
  last_seen_at: Timestamp | null;
  created_at: Timestamp;
}
interface DeviceSubscriptionsInsert {
  id?: Uuid;
  user_id: Uuid;
  platform: DevicePlatformEnum;
  provider: string;
  push_token: string;
  notifications_enabled?: boolean;
  last_seen_at?: Timestamp | null;
  created_at?: Timestamp;
}

// --- notification_preferences ---
interface NotificationPreferencesRow {
  id: Uuid;
  user_id: Uuid;
  baby_id: Uuid | null;
  feeding_reminders_enabled: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  reminder_minutes_before: number;
  created_at: Timestamp;
  updated_at: Timestamp;
}
interface NotificationPreferencesInsert {
  id?: Uuid;
  user_id: Uuid;
  baby_id?: Uuid | null;
  feeding_reminders_enabled?: boolean;
  quiet_hours_start?: string | null;
  quiet_hours_end?: string | null;
  reminder_minutes_before?: number;
  created_at?: Timestamp;
  updated_at?: Timestamp;
}

// --- notification_jobs ---
interface NotificationJobsRow {
  id: Uuid;
  household_id: Uuid;
  baby_id: Uuid;
  scheduled_for: Timestamp;
  notification_type: string;
  status: NotificationJobStatusEnum;
  deduplication_key: string;
  attempt_count: number;
  last_error: string | null;
  sent_at: Timestamp | null;
  created_at: Timestamp;
}
interface NotificationJobsInsert {
  id?: Uuid;
  household_id: Uuid;
  baby_id: Uuid;
  scheduled_for: Timestamp;
  notification_type: string;
  status?: NotificationJobStatusEnum;
  deduplication_key: string;
  attempt_count?: number;
  last_error?: string | null;
  sent_at?: Timestamp | null;
  created_at?: Timestamp;
}

// --- billing_entitlements ---
interface BillingEntitlementsRow {
  id: Uuid;
  household_id: Uuid;
  provider: BillingProviderEnum;
  provider_customer_id: string | null;
  provider_subscription_id: string | null;
  plan: string | null;
  status: BillingStatusEnum;
  current_period_end: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}
interface BillingEntitlementsInsert {
  id?: Uuid;
  household_id: Uuid;
  provider?: BillingProviderEnum;
  provider_customer_id?: string | null;
  provider_subscription_id?: string | null;
  plan?: string | null;
  status?: BillingStatusEnum;
  current_period_end?: Timestamp | null;
  created_at?: Timestamp;
  updated_at?: Timestamp;
}

// --- stripe_events ---
interface StripeEventsRow {
  id: string;
  type: string;
  processed_at: Timestamp | null;
  created_at: Timestamp;
}
interface StripeEventsInsert {
  id: string;
  type: string;
  processed_at?: Timestamp | null;
  created_at?: Timestamp;
}

// --- Enums (intern; öffentlich über Database['public']['Enums']) ---
type HouseholdRoleEnum = 'owner' | 'caregiver' | 'viewer';
type InvitationStatusEnum = 'pending' | 'accepted' | 'revoked' | 'expired';
type FeedTypeEnum = 'breast_milk' | 'formula' | 'mixed' | 'other';
type ScheduleModeEnum = 'interval' | 'fixed_times' | 'manual';
type ScheduleAnchorEnum = 'last_feeding' | 'planned_time';
type ManualPlanStatusEnum = 'planned' | 'completed' | 'skipped' | 'cancelled';
type DevicePlatformEnum = 'web' | 'ios' | 'android';
type NotificationJobStatusEnum = 'pending' | 'processing' | 'sent' | 'cancelled' | 'failed';
type BillingProviderEnum = 'stripe' | 'apple' | 'google' | 'revenuecat';
type BillingStatusEnum = 'active' | 'trialing' | 'past_due' | 'cancelled' | 'expired';
type SexAtBirthEnum = 'female' | 'male' | 'intersex' | 'unspecified';
type MeasurementContextEnum =
  | 'birth'
  | 'home'
  | 'pediatrician'
  | 'midwife'
  | 'hospital'
  | 'other';

// Homomorphes Mapping fügt eine implizite Index-Signatur hinzu, sodass die
// Interface-basierten Row/Insert-Typen den supabase-js `GenericTable`-Constraint
// (Record<string, unknown>) erfüllen.
type Indexable<T> = { [K in keyof T]: T[K] };
type Table<R, I> = {
  Row: Indexable<R>;
  Insert: Indexable<I>;
  Update: Partial<Indexable<I>>;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: Table<ProfilesRow, ProfilesInsert>;
      households: Table<HouseholdsRow, HouseholdsInsert>;
      household_members: Table<HouseholdMembersRow, HouseholdMembersInsert>;
      household_invitations: Table<HouseholdInvitationsRow, HouseholdInvitationsInsert>;
      babies: Table<BabiesRow, BabiesInsert>;
      feeding_entries: Table<FeedingEntriesRow, FeedingEntriesInsert>;
      feeding_schedules: Table<FeedingSchedulesRow, FeedingSchedulesInsert>;
      feeding_schedule_times: Table<FeedingScheduleTimesRow, FeedingScheduleTimesInsert>;
      manual_feeding_plans: Table<ManualFeedingPlansRow, ManualFeedingPlansInsert>;
      growth_measurements: Table<GrowthMeasurementsRow, GrowthMeasurementsInsert>;
      device_subscriptions: Table<DeviceSubscriptionsRow, DeviceSubscriptionsInsert>;
      notification_preferences: Table<NotificationPreferencesRow, NotificationPreferencesInsert>;
      notification_jobs: Table<NotificationJobsRow, NotificationJobsInsert>;
      billing_entitlements: Table<BillingEntitlementsRow, BillingEntitlementsInsert>;
      stripe_events: Table<StripeEventsRow, StripeEventsInsert>;
    };
    Views: Record<never, never>;
    Functions: {
      create_household: {
        Args: { p_name: string };
        Returns: string;
      };
      accept_invitation: {
        Args: { p_token_hash: string };
        Returns: string;
      };
      get_household_members: {
        Args: { p_household_id: string };
        Returns: { user_id: string; role: HouseholdRoleEnum; display_name: string | null }[];
      };
    };
    Enums: {
      household_role: HouseholdRoleEnum;
      invitation_status: InvitationStatusEnum;
      feed_type: FeedTypeEnum;
      schedule_mode: ScheduleModeEnum;
      schedule_anchor: ScheduleAnchorEnum;
      manual_plan_status: ManualPlanStatusEnum;
      device_platform: DevicePlatformEnum;
      notification_job_status: NotificationJobStatusEnum;
      billing_provider: BillingProviderEnum;
      billing_status: BillingStatusEnum;
      sex_at_birth: SexAtBirthEnum;
      measurement_context: MeasurementContextEnum;
    };
    CompositeTypes: Record<never, never>;
  };
}
