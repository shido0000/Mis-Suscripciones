export type Category =
  | 'Streaming'
  | 'Música'
  | 'Deporte'
  | 'Software'
  | 'Prensa'
  | 'Otros';

export type BillingFrequency = 'mensual' | 'trimestral' | 'anual';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type CountryOverride = 'auto' | 'CU' | 'INTL';

export type CurrencyCode = 'USD' | 'EUR' | 'CUP';

export type ScreenId = 'panel' | 'editor' | 'ajustes' | 'premium';

export interface Subscription {
  id: string;
  name: string;
  price: number;
  frequency: BillingFrequency;
  nextBillingDate: string; // YYYY-MM-DD
  category: Category;
  color: string; // Hex color
  note: string;
  active: boolean;
  canceledAt?: string; // ISO date string
  canceledSavedAmount?: number; // Price captured at cancellation time
}

export interface PaymentConfig {
  paypalUrl: string;
  cardNumber: string;
  whatsappNumber: string;
  countryOverride: CountryOverride;
}

export interface AppSettings {
  theme: ThemeMode;
  currency: CurrencyCode;
  notificationsEnabled: boolean;
  reminderDays: number; // 3 default (free), 5 or 7 (premium)
  isPremium: boolean;
  activationCode?: string;
  unlockedAt?: string;
  totalSaved: number;
  payment: PaymentConfig;
}
