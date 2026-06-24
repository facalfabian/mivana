import type { Database } from './database.generated';

export type { Database, Json } from './database.generated';
export * from './enums';

type PublicSchema = Database['public'];
type TableName = keyof PublicSchema['Tables'];

export type Tables<T extends TableName> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends TableName> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends TableName> = PublicSchema['Tables'][T]['Update'];

export type Profile = Tables<'profiles'>;
export type Household = Tables<'households'>;
export type HouseholdMember = Tables<'household_members'>;
export type HouseholdInvitation = Tables<'household_invitations'>;
export type Baby = Tables<'babies'>;
export type FeedingEntry = Tables<'feeding_entries'>;
export type FeedingSchedule = Tables<'feeding_schedules'>;
export type FeedingScheduleTime = Tables<'feeding_schedule_times'>;
export type ManualFeedingPlan = Tables<'manual_feeding_plans'>;
export type GrowthMeasurement = Tables<'growth_measurements'>;
/** @deprecated Verwende GrowthMeasurement */
export type WeightEntry = GrowthMeasurement;
export type DeviceSubscription = Tables<'device_subscriptions'>;
export type NotificationPreference = Tables<'notification_preferences'>;
export type NotificationJob = Tables<'notification_jobs'>;
export type BillingEntitlement = Tables<'billing_entitlements'>;
