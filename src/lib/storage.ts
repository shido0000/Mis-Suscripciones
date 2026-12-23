import type { AppSettings, Subscription } from '../types';
import { createSeedSubscriptions } from './subscriptions';

const SUBSCRIPTIONS_KEY = 'mis_suscripciones_v1_items';
const SETTINGS_KEY = 'mis_suscripciones_v1_settings';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'auto',
  currency: 'USD',
  notificationsEnabled: false,
  reminderDays: 3,
  isPremium: false,
  totalSaved: 9.99,
  payment: {
    paypalUrl: 'https://paypal.me/tu-negocio',
    cardNumber: '9225 4500 1234 5678',
    whatsappNumber: '+53 5123 4567',
    countryOverride: 'auto',
  },
};

export function loadSubscriptions(): Subscription[] {
  try {
    const raw = localStorage.getItem(SUBSCRIPTIONS_KEY);
    if (!raw) {
      const seed = createSeedSubscriptions();
      saveSubscriptions(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return createSeedSubscriptions();
    }
    return parsed;
  } catch {
    return createSeedSubscriptions();
  }
}

export function saveSubscriptions(items: Subscription[]): void {
  try {
    localStorage.setItem(SUBSCRIPTIONS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      saveSettings(DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      payment: {
        ...DEFAULT_SETTINGS.payment,
        ...(parsed?.payment || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors silently
  }
}
