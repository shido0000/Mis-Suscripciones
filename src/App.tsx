import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CreditCard,
  LayoutDashboard,
  Moon,
  PlusCircle,
  Settings,
  Sun,
} from 'lucide-react';
import type {
  AppSettings,
  PaymentConfig,
  ScreenId,
  Subscription,
} from './types';
import {
  FREE_SUBSCRIPTION_LIMIT,
  createSeedSubscriptions,
  formatCurrency,
  formatDaysUntil,
  getDaysUntil,
  toMonthlyEquivalent,
} from './lib/subscriptions';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  loadSubscriptions,
  saveSettings,
  saveSubscriptions,
} from './lib/storage';
import { PanelScreen } from './components/PanelScreen';
import { EditorScreen } from './components/EditorScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { PremiumScreen } from './components/PremiumScreen';

export default function App() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(() => loadSubscriptions());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [screen, setScreen] = useState<ScreenId>('panel');
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  // Persist locally
  useEffect(() => {
    saveSubscriptions(subscriptions);
  }, [subscriptions]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Apply light / dark / auto theme to documentElement
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        settings.theme === 'dark' || (settings.theme === 'auto' && mediaQuery.matches);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    if (settings.theme === 'auto') {
      mediaQuery.addEventListener('change', applyTheme);
      return () => mediaQuery.removeEventListener('change', applyTheme);
    }
  }, [settings.theme]);

  const activeSubscriptions = useMemo(
    () => subscriptions.filter((s) => s.active),
    [subscriptions]
  );

  const monthlyTotal = useMemo(
    () =>
      activeSubscriptions.reduce(
        (sum, sub) => sum + toMonthlyEquivalent(sub.price, sub.frequency),
        0
      ),
    [activeSubscriptions]
  );

  const upcomingAlerts = useMemo(
    () =>
      activeSubscriptions
        .filter((sub) => {
          const d = getDaysUntil(sub.nextBillingDate);
          return d >= 0 && d <= settings.reminderDays;
        })
        .sort((a, b) => getDaysUntil(a.nextBillingDate) - getDaysUntil(b.nextBillingDate)),
    [activeSubscriptions, settings.reminderDays]
  );

  // Trigger browser local notification when enabled and upcoming charges exist
  const triggerLocalNotification = useCallback(
    async (forceFeedback = false) => {
      if (upcomingAlerts.length === 0) {
        if (forceFeedback) {
          notify(`No tienes cobros en los próximos ${settings.reminderDays} días.`);
        }
        return;
      }

      const first = upcomingAlerts[0];
      const title = 'Mis Suscripciones · Próximo cobro';
      const body =
        upcomingAlerts.length === 1
          ? `${first.name} (${formatCurrency(first.price, settings.currency)}) vence ${formatDaysUntil(
              getDaysUntil(first.nextBillingDate)
            )}.`
          : `Tienes ${upcomingAlerts.length} cobros próximos. El más cercano: ${first.name} (${formatDaysUntil(
              getDaysUntil(first.nextBillingDate)
            )}).`;

      if (typeof window !== 'undefined' && 'Notification' in window) {
        try {
          if (Notification.permission === 'granted') {
            new Notification(title, { body });
            if (forceFeedback) notify('Notificación local enviada.');
            return;
          }
          if (forceFeedback && Notification.permission !== 'denied') {
            const perm = await Notification.requestPermission();
            if (perm === 'granted') {
              new Notification(title, { body });
              notify('Notificaciones activadas y aviso enviado.');
              return;
            }
          }
        } catch {
          // Fallback to in-app toast below
        }
      }

      notify(`${title}: ${body}`);
    },
    [upcomingAlerts, settings.currency, settings.reminderDays, notify]
  );

  useEffect(() => {
    if (settings.notificationsEnabled && upcomingAlerts.length > 0) {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        void triggerLocalNotification(false);
      }
    }
    // Run only when notifications toggle is turned on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.notificationsEnabled]);

  function handleUpdateSettings(patch: Partial<AppSettings>) {
    setSettings((prev) => ({ ...prev, ...patch }));
  }

  function handleUpdatePayment(patch: Partial<PaymentConfig>) {
    setSettings((prev) => ({
      ...prev,
      payment: { ...prev.payment, ...patch },
    }));
  }

  function handleOpenAdd() {
    setEditingSub(null);
    setScreen('editor');
  }

  function handleOpenEdit(sub: Subscription) {
    setEditingSub(sub);
    setScreen('editor');
  }

  function handleSaveSubscription(
    data: Omit<Subscription, 'id' | 'active'>,
    existingId?: string
  ) {
    if (existingId) {
      setSubscriptions((prev) =>
        prev.map((item) => (item.id === existingId ? { ...item, ...data } : item))
      );
      notify(`"${data.name}" actualizada.`);
    } else {
      if (!settings.isPremium && activeSubscriptions.length >= FREE_SUBSCRIPTION_LIMIT) {
        setScreen('premium');
        notify(`El plan gratis permite hasta ${FREE_SUBSCRIPTION_LIMIT} suscripciones activas.`);
        return;
      }
      const next: Subscription = {
        ...data,
        id: `sub-${Date.now()}`,
        active: true,
      };
      setSubscriptions((prev) => [...prev, next]);
      notify(`"${data.name}" añadida.`);
    }
    setEditingSub(null);
    setScreen('panel');
  }

  function handleCancelSubscription(sub: Subscription) {
    if (!sub.active) return;
    setSubscriptions((prev) =>
      prev.map((item) =>
        item.id === sub.id
          ? {
              ...item,
              active: false,
              canceledAt: new Date().toISOString(),
              canceledSavedAmount: sub.price,
            }
          : item
      )
    );
    setSettings((prev) => ({
      ...prev,
      totalSaved: Math.round((prev.totalSaved + sub.price) * 100) / 100,
    }));
    notify(
      `"${sub.name}" cancelada. Se sumaron ${formatCurrency(sub.price, settings.currency)} al ahorro.`
    );
    if (screen === 'editor') {
      setEditingSub(null);
      setScreen('ajustes');
    }
  }

  function handleReactivateSubscription(sub: Subscription) {
    if (!settings.isPremium && activeSubscriptions.length >= FREE_SUBSCRIPTION_LIMIT) {
      notify(`Límite de ${FREE_SUBSCRIPTION_LIMIT} activas alcanzado. Activa Premium para reactivarla.`);
      setScreen('premium');
      return;
    }
    const savedBefore = sub.canceledSavedAmount ?? 0;
    setSubscriptions((prev) =>
      prev.map((item) =>
        item.id === sub.id
          ? { ...item, active: true, canceledAt: undefined, canceledSavedAmount: undefined }
          : item
      )
    );
    if (savedBefore > 0) {
      setSettings((prev) => ({
        ...prev,
        totalSaved: Math.max(0, Math.round((prev.totalSaved - savedBefore) * 100) / 100),
      }));
    }
    notify(`"${sub.name}" reactivada.`);
  }

  function handleDeleteSubscription(id: string) {
    const target = subscriptions.find((s) => s.id === id);
    setSubscriptions((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      notify(`"${target.name}" eliminada.`);
    }
    if (screen === 'editor') {
      setEditingSub(null);
      setScreen('panel');
    }
  }

  function handleUnlockPremium(code: string) {
    setSettings((prev) => ({
      ...prev,
      isPremium: true,
      activationCode: code,
      unlockedAt: new Date().toISOString(),
    }));
    notify('Premium activado de forma permanente. ¡Gracias!');
  }

  function handleResetSampleData() {
    setSubscriptions(createSeedSubscriptions());
    setSettings((prev) => ({
      ...prev,
      totalSaved: DEFAULT_SETTINGS.totalSaved,
    }));
    notify('Datos de ejemplo restaurados.');
  }

  function toggleQuickTheme() {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    handleUpdateSettings({ theme: isCurrentlyDark ? 'light' : 'dark' });
  }

  const navItems: { id: ScreenId; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'panel', label: 'Panel', icon: LayoutDashboard },
    { id: 'editor', label: 'Añadir', icon: PlusCircle },
    { id: 'ajustes', label: 'Ajustes', icon: Settings },
    { id: 'premium', label: 'Premium', icon: CreditCard },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 dark:bg-[#0B1016] dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-60 lg:flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#10161F]">
        <div className="flex h-16 items-center px-6">
          <button
            type="button"
            onClick={() => setScreen('panel')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Mis Suscripciones
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navegación principal">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = screen === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === 'editor') setEditingSub(null);
                  setScreen(id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-5 dark:border-slate-800 space-y-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Gasto mensual</p>
            <p className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
              {formatCurrency(monthlyTotal, settings.currency)}
            </p>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{settings.isPremium ? 'Plan Premium' : 'Plan gratis'}</span>
            <button
              type="button"
              onClick={toggleQuickTheme}
              aria-label="Cambiar tema claro u oscuro"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
              <Moon className="block h-4 w-4 dark:hidden" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Sticky Header (<=52px) */}
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#10161F]/90 lg:hidden">
        <button
          type="button"
          onClick={() => setScreen('panel')}
          className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          Mis Suscripciones
        </button>

        <button
          type="button"
          onClick={toggleQuickTheme}
          aria-label="Cambiar tema claro u oscuro"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Sun className="hidden h-[18px] w-[18px] dark:block" aria-hidden="true" />
          <Moon className="block h-[18px] w-[18px] dark:hidden" aria-hidden="true" />
        </button>
      </header>

      {/* Main Content Canvas */}
      <main className="lg:pl-60">
        <div className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 lg:px-10 lg:py-9">
          {screen === 'panel' && (
            <PanelScreen
              subscriptions={subscriptions}
              currency={settings.currency}
              isPremium={settings.isPremium}
              reminderDays={settings.reminderDays}
              onAddNew={handleOpenAdd}
              onEdit={handleOpenEdit}
              onOpenPremium={() => setScreen('premium')}
            />
          )}

          {screen === 'editor' && (
            <EditorScreen
              key={editingSub?.id ?? 'new'}
              editing={editingSub}
              activeCount={activeSubscriptions.length}
              currency={settings.currency}
              isPremium={settings.isPremium}
              onSave={handleSaveSubscription}
              onCancelSubscription={handleCancelSubscription}
              onDelete={handleDeleteSubscription}
              onBack={() => {
                setEditingSub(null);
                setScreen('panel');
              }}
              onOpenPremium={() => setScreen('premium')}
            />
          )}

          {screen === 'ajustes' && (
            <SettingsScreen
              subscriptions={subscriptions}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onUpdatePayment={handleUpdatePayment}
              onCancelSubscription={handleCancelSubscription}
              onReactivateSubscription={handleReactivateSubscription}
              onDeleteSubscription={handleDeleteSubscription}
              onOpenPremium={() => setScreen('premium')}
              onResetSampleData={handleResetSampleData}
              onTestNotification={() => void triggerLocalNotification(true)}
              onNotify={notify}
            />
          )}

          {screen === 'premium' && (
            <PremiumScreen
              settings={settings}
              onUnlockPremium={handleUnlockPremium}
              onOpenSettings={() => setScreen('ajustes')}
              onNotify={notify}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (4 tabs, thumb zone) */}
      <nav
        aria-label="Navegación inferior"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-4 items-center border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#10161F]/95 lg:hidden"
      >
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = screen === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (id === 'editor') setEditingSub(null);
                setScreen(id);
              }}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 transition-colors ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
              <span className="text-[11px] font-medium tracking-tight">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Subtle Toast Banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-md rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900 lg:bottom-6 lg:left-auto lg:right-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
