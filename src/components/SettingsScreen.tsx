import { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Download,
  FileText,
  Lock,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  AppSettings,
  CountryOverride,
  CurrencyCode,
  PaymentConfig,
  Subscription,
  ThemeMode,
} from '../types';
import {
  FREQUENCY_LABELS,
  formatCurrency,
  generateSummaryText,
  getInitial,
  toMonthlyEquivalent,
} from '../lib/subscriptions';
import { generateDemoActivationCode, resolveEffectiveCountry } from '../lib/activation';

interface SettingsScreenProps {
  subscriptions: Subscription[];
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdatePayment: (patch: Partial<PaymentConfig>) => void;
  onCancelSubscription: (sub: Subscription) => void;
  onReactivateSubscription: (sub: Subscription) => void;
  onDeleteSubscription: (id: string) => void;
  onOpenPremium: () => void;
  onResetSampleData: () => void;
  onTestNotification: () => void;
  onNotify: (message: string) => void;
}

export function SettingsScreen({
  subscriptions,
  settings,
  onUpdateSettings,
  onUpdatePayment,
  onCancelSubscription,
  onReactivateSubscription,
  onDeleteSubscription,
  onOpenPremium,
  onResetSampleData,
  onTestNotification,
  onNotify,
}: SettingsScreenProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showExportPreview, setShowExportPreview] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const activeSubs = useMemo(() => subscriptions.filter((s) => s.active), [subscriptions]);
  const inactiveSubs = useMemo(() => subscriptions.filter((s) => !s.active), [subscriptions]);

  const effectiveCountry = useMemo(
    () => resolveEffectiveCountry(settings.payment.countryOverride),
    [settings.payment.countryOverride]
  );

  const summaryText = useMemo(
    () => generateSummaryText(subscriptions, settings.totalSaved, settings.currency),
    [subscriptions, settings.totalSaved, settings.currency]
  );

  const demoCode = useMemo(() => generateDemoActivationCode('MS26PAY'), []);

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      onNotify('Resumen copiado al portapapeles.');
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      setShowExportPreview(true);
      onNotify('Selecciona el texto abajo para copiarlo.');
    }
  }

  function handleDownloadSummary() {
    const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `resumen-suscripciones-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify('Resumen descargado en formato texto.');
  }

  async function handleCopyDemoCode() {
    try {
      await navigator.clipboard.writeText(demoCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          Ajustes y resumen
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Controla tu ahorro acumulado, cancelaciones, exportación y opciones de pago.
        </p>
      </div>

      {/* Savings Highlight + Export Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Cumulative Savings Counter */}
        <section
          aria-label="Contador de ahorro acumulado"
          className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131A24]"
        >
          <div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Ahorro acumulado
            </p>
            <p className="mt-2 font-display text-4xl font-bold tracking-tight text-teal-700 dark:text-teal-400 tabular-nums sm:text-5xl">
              {formatCurrency(settings.totalSaved, settings.currency)}
            </p>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Cada vez que marcas una suscripción como cancelada, su precio se suma a este contador y pasa a inactivas.
            </p>
          </div>

          <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {inactiveSubs.length}{' '}
            {inactiveSubs.length === 1 ? 'suscripción cancelada' : 'suscripciones canceladas'} ·{' '}
            {activeSubs.length} activas actualmente
          </p>
        </section>

        {/* Text Export Card */}
        <section
          aria-label="Exportar resumen en texto"
          className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131A24]"
        >
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Exportar resumen en texto
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Genera un listado completo de tus suscripciones activas, gasto por categoría y ahorro total para guardar o compartir.
                </p>
              </div>
              <FileText
                className="h-5 w-5 shrink-0 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
            </div>

            {!settings.isPremium ? (
              <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-900/70">
                <div className="flex items-start gap-3">
                  <Lock
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      Función incluida en Premium
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Activa tu código para exportar tu resumen en texto plano y añadir suscripciones sin límite.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenPremium}
                  className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
                >
                  Activar Premium
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
                  >
                    {copiedSummary ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copiedSummary ? 'Copiado' : 'Copiar resumen'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSummary}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4" />
                    Descargar .txt
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowExportPreview((v) => !v)}
                    className="inline-flex min-h-[44px] items-center px-3 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                  >
                    {showExportPreview ? 'Ocultar vista previa' : 'Ver texto'}
                  </button>
                </div>

                {showExportPreview && (
                  <pre className="max-h-56 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 whitespace-pre-wrap">
                    {summaryText}
                  </pre>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Active Subscriptions Quick Cancel */}
      <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131A24] overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Cancelar una suscripción activa
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Pulsa el botón cuando hayas dado de baja un servicio para sumar su importe al ahorro acumulado.
          </p>
        </div>
        {activeSubs.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No tienes suscripciones activas por cancelar.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {activeSubs.map((sub) => (
              <li
                key={sub.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white"
                    style={{ backgroundColor: sub.color }}
                    aria-hidden="true"
                  >
                    {getInitial(sub.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {sub.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {sub.category} · {formatCurrency(sub.price, settings.currency)}{' '}
                      {FREQUENCY_LABELS[sub.frequency].toLowerCase()}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onCancelSubscription(sub)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:text-slate-200 dark:hover:border-teal-800 dark:hover:bg-teal-950/40 dark:hover:text-teal-300 whitespace-nowrap shrink-0"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  He cancelado esta suscripción
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Inactive / Canceled Subscriptions */}
      <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131A24] overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Suscripciones inactivas ({inactiveSubs.length})
          </h2>
        </div>
        {inactiveSubs.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Aquí aparecerán las suscripciones que hayas cancelado.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {inactiveSubs.map((sub) => (
              <li
                key={sub.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3 min-w-0 opacity-80">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white grayscale-[35%]"
                    style={{ backgroundColor: sub.color }}
                    aria-hidden="true"
                  >
                    {getInitial(sub.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-700 line-through dark:text-slate-300">
                      {sub.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {sub.category} · {formatCurrency(sub.price, settings.currency)} (
                      {formatCurrency(toMonthlyEquivalent(sub.price, sub.frequency), settings.currency)}
                      /mes)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onReactivateSubscription(sub)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reactivar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSubscription(sub.id)}
                    aria-label={`Eliminar ${sub.name}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Preferences & Payments Config */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
        {/* General Preferences */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A24] sm:p-6 space-y-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Apariencia y recordatorios
          </h2>

          {/* Theme Mode */}
          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Tema visual
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
              {(
                [
                  { id: 'auto', label: 'Automático', icon: Monitor },
                  { id: 'light', label: 'Claro', icon: Sun },
                  { id: 'dark', label: 'Oscuro', icon: Moon },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = settings.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: id as ThemeMode })}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Currency */}
          <div>
            <label
              htmlFor="settings-currency"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Moneda
            </label>
            <select
              id="settings-currency"
              value={settings.currency}
              onChange={(e) => onUpdateSettings({ currency: e.target.value as CurrencyCode })}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="USD">Dólar estadounidense (USD)</option>
              <option value="EUR">Euro (EUR)</option>
              <option value="CUP">Peso cubano (CUP)</option>
            </select>
          </div>

          {/* Notifications & Lead Days */}
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Notificaciones locales
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aviso {settings.reminderDays} días antes de cada cobro.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.notificationsEnabled}
                onClick={() =>
                  onUpdateSettings({ notificationsEnabled: !settings.notificationsEnabled })
                }
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                  settings.notificationsEnabled
                    ? 'bg-teal-700 dark:bg-teal-500'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${
                    settings.notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onTestNotification}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                Probar aviso ahora
              </button>

              {settings.isPremium && (
                <select
                  aria-label="Días de anticipación del recordatorio"
                  value={settings.reminderDays}
                  onChange={(e) => onUpdateSettings({ reminderDays: Number(e.target.value) })}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value={3}>Avisar 3 días antes</option>
                  <option value={5}>Avisar 5 días antes (Premium)</option>
                  <option value={7}>Avisar 7 días antes (Premium)</option>
                </select>
              )}
            </div>
          </div>

          {/* Reset sample data */}
          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs font-medium text-slate-500 underline-offset-4 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
              >
                Restaurar datos de ejemplo
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  ¿Restaurar suscripciones iniciales?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetSampleData();
                    setConfirmReset(false);
                  }}
                  className="min-h-[36px] rounded-lg bg-slate-900 px-3 text-xs font-medium text-white dark:bg-slate-100 dark:text-slate-900"
                >
                  Sí, restaurar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Pagos Section (Required spec) */}
        <section
          aria-label="Configuración de pagos"
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A24] sm:p-6 space-y-4"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Pagos
            </h2>
            <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
              {settings.isPremium ? 'Premium activo' : 'Plan gratis'}
            </span>
          </div>

          <div>
            <label
              htmlFor="pay-country"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              País para pantalla de pago (pruebas)
            </label>
            <select
              id="pay-country"
              value={settings.payment.countryOverride}
              onChange={(e) =>
                onUpdatePayment({ countryOverride: e.target.value as CountryOverride })
              }
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="auto">
                Automático ({effectiveCountry.reliable ? effectiveCountry.code : 'No fiable → Internacional'})
              </option>
              <option value="CU">Simular Cuba (CU — Tarjeta y WhatsApp)</option>
              <option value="INTL">Simular Internacional (PayPal)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pay-paypal"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Enlace de PayPal
            </label>
            <input
              id="pay-paypal"
              type="url"
              value={settings.payment.paypalUrl}
              onChange={(e) => onUpdatePayment({ paypalUrl: e.target.value })}
              placeholder="https://paypal.me/tu-negocio"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="pay-card"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Número de tarjeta (Cuba)
            </label>
            <input
              id="pay-card"
              type="text"
              value={settings.payment.cardNumber}
              onChange={(e) => onUpdatePayment({ cardNumber: e.target.value })}
              placeholder="9225 4500 1234 5678"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="pay-whatsapp"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Número de WhatsApp del negocio
            </label>
            <input
              id="pay-whatsapp"
              type="tel"
              value={settings.payment.whatsappNumber}
              onChange={(e) => onUpdatePayment({ whatsappNumber: e.target.value })}
              placeholder="+53 5123 4567"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Testing helper for admin verification code */}
          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Código de prueba válido (solo para pruebas de administración):
            </p>
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-900">
              <span className="font-mono text-sm font-semibold tracking-wider text-slate-900 dark:text-slate-100">
                {demoCode}
              </span>
              <button
                type="button"
                onClick={handleCopyDemoCode}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCode ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            {settings.isPremium && (
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    isPremium: false,
                    activationCode: undefined,
                    unlockedAt: undefined,
                    reminderDays: 3,
                  })
                }
                className="mt-3 text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
              >
                Volver temporalmente a plan gratis (pruebas)
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
