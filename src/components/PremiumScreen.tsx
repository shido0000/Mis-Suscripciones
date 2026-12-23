import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import type { AppSettings } from '../types';
import {
  buildWhatsAppUrl,
  formatActivationInput,
  resolveEffectiveCountry,
  validateActivationCode,
} from '../lib/activation';

interface PremiumScreenProps {
  settings: AppSettings;
  onUnlockPremium: (code: string) => void;
  onOpenSettings: () => void;
  onNotify: (message: string) => void;
}

export function PremiumScreen({
  settings,
  onUnlockPremium,
  onOpenSettings,
  onNotify,
}: PremiumScreenProps) {
  const [codeInput, setCodeInput] = useState('');
  const [validationError, setValidationError] = useState('');
  const [copiedCard, setCopiedCard] = useState(false);

  const effectiveCountry = useMemo(
    () => resolveEffectiveCountry(settings.payment.countryOverride),
    [settings.payment.countryOverride]
  );

  const safePaypalUrl = useMemo(() => {
    const trimmed = settings.payment.paypalUrl.trim();
    if (!trimmed) return 'https://paypal.me/tu-negocio';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }, [settings.payment.paypalUrl]);

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl(settings.payment.whatsappNumber, settings.payment.cardNumber),
    [settings.payment.whatsappNumber, settings.payment.cardNumber]
  );

  async function handleCopyCard() {
    try {
      await navigator.clipboard.writeText(settings.payment.cardNumber);
      setCopiedCard(true);
      onNotify('Número de tarjeta copiado.');
      setTimeout(() => setCopiedCard(false), 1800);
    } catch {
      onNotify('No se pudo copiar automáticamente.');
    }
  }

  function handleActivate(e: FormEvent) {
    e.preventDefault();
    const result = validateActivationCode(codeInput);
    if (!result.valid) {
      setValidationError(result.reason ?? 'Código inválido.');
      return;
    }
    setValidationError('');
    onUnlockPremium(codeInput.trim().toUpperCase());
    setCodeInput('');
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Premium y pago
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pago único, sin suscripciones recurrentes ni anuncios. Todo funciona localmente en tu dispositivo.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="text-left text-xs font-medium text-teal-700 underline-offset-4 hover:underline dark:text-teal-400 whitespace-nowrap shrink-0"
        >
          Región: {effectiveCountry.isCuba ? 'Cuba (CU)' : effectiveCountry.reliable ? effectiveCountry.code : 'Internacional'} · Cambiar en Ajustes
        </button>
      </div>

      {/* Already Unlocked State */}
      {settings.isPremium && (
        <section className="rounded-2xl border border-teal-200 bg-teal-50/70 p-6 dark:border-teal-900/60 dark:bg-teal-950/30">
          <div className="flex items-start gap-3.5">
            <CheckCircle2
              className="mt-0.5 h-6 w-6 shrink-0 text-teal-700 dark:text-teal-400"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-teal-950 dark:text-teal-100">
                Premium desbloqueado de forma permanente
              </h2>
              <p className="mt-1 text-sm text-teal-900/80 dark:text-teal-200/85">
                Tienes acceso a suscripciones ilimitadas, exportación de resumen en texto y recordatorios avanzados (3, 5 o 7 días).
              </p>
              {settings.activationCode && (
                <p className="mt-3 font-mono text-xs text-teal-800 dark:text-teal-300">
                  Código validado: {settings.activationCode}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Comparison Table */}
      <section
        aria-label="Comparación entre plan gratis y Premium"
        className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131A24] overflow-hidden"
      >
        <div className="grid grid-cols-12 border-b border-slate-100 px-5 py-3.5 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="col-span-6">Función</div>
          <div className="col-span-3 text-center">Gratis</div>
          <div className="col-span-3 text-center text-teal-700 dark:text-teal-400">Premium</div>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          <div className="grid grid-cols-12 items-center px-5 py-3.5">
            <div className="col-span-6 text-slate-900 dark:text-slate-100">
              Suscripciones activas
            </div>
            <div className="col-span-3 text-center text-slate-500 dark:text-slate-400 tabular-nums">
              Hasta 5
            </div>
            <div className="col-span-3 text-center font-semibold text-slate-900 dark:text-slate-100">
              Ilimitadas
            </div>
          </div>
          <div className="grid grid-cols-12 items-center px-5 py-3.5">
            <div className="col-span-6 text-slate-900 dark:text-slate-100">
              Exportar resumen en texto
            </div>
            <div className="col-span-3 text-center text-slate-400">—</div>
            <div className="col-span-3 flex justify-center text-teal-700 dark:text-teal-400">
              <Check className="h-4 w-4" aria-label="Incluido" />
            </div>
          </div>
          <div className="grid grid-cols-12 items-center px-5 py-3.5">
            <div className="col-span-6 text-slate-900 dark:text-slate-100">
              Recordatorios avanzados
            </div>
            <div className="col-span-3 text-center text-slate-500 dark:text-slate-400">
              3 días
            </div>
            <div className="col-span-3 text-center font-semibold text-slate-900 dark:text-slate-100">
              3, 5 o 7 días
            </div>
          </div>
          <div className="grid grid-cols-12 items-center px-5 py-3.5">
            <div className="col-span-6 text-slate-900 dark:text-slate-100">
              Persistencia local sin cuenta
            </div>
            <div className="col-span-3 flex justify-center text-teal-700 dark:text-teal-400">
              <Check className="h-4 w-4" aria-label="Incluido" />
            </div>
            <div className="col-span-3 flex justify-center text-teal-700 dark:text-teal-400">
              <Check className="h-4 w-4" aria-label="Incluido" />
            </div>
          </div>
        </div>
      </section>

      {/* Payment Method + Activation Code */}
      {!settings.isPremium && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Payment Step (Country-Aware) */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131A24] space-y-5">
            {effectiveCountry.isCuba ? (
              <>
                <div className="flex items-start gap-3">
                  <CreditCard
                    className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                      Pago por transferencia en Cuba
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      Realiza la transferencia a la tarjeta indicada y envíanos la captura por WhatsApp para recibir tu código de activación.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/70 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Número de tarjeta
                      </p>
                      <p className="mt-0.5 font-mono text-lg font-semibold tracking-wider text-slate-900 dark:text-slate-100 tabular-nums">
                        {settings.payment.cardNumber}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCard}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 shrink-0"
                    >
                      {copiedCard ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedCard ? 'Copiado' : 'Copiar'}
                    </button>
                  </div>

                  <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Teléfono de contacto (WhatsApp)
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {settings.payment.whatsappNumber}
                    </p>
                  </div>

                  <ol className="list-decimal space-y-1 border-t border-slate-200 pl-4 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <li>Copia el número de tarjeta y realiza la transferencia desde Transfermóvil o Enzona.</li>
                    <li>Toma una captura del comprobante de confirmación.</li>
                    <li>Pulsa el botón inferior para enviarla por WhatsApp y recibir tu código XXXX-XXXX.</li>
                  </ol>
                </div>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Enviar captura por WhatsApp
                  <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                </a>
              </>
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <CreditCard
                    className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                      Pago internacional con PayPal
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      Completa tu pago en el enlace oficial de PayPal. Una vez confirmado, recibirás tu código de activación con formato XXXX-XXXX.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/70">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Enlace configurado
                  </p>
                  <p className="mt-1 truncate font-mono text-sm text-slate-800 dark:text-slate-200">
                    {safePaypalUrl}
                  </p>
                </div>

                <a
                  href={safePaypalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                >
                  Pagar con PayPal
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>

                {!effectiveCountry.reliable && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No pudimos detectar tu país automáticamente. Si estás en Cuba, puedes cambiarlo manualmente en{' '}
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="font-medium text-teal-700 underline dark:text-teal-400"
                    >
                      Ajustes → Pagos
                    </button>
                    .
                  </p>
                )}
              </>
            )}

            {/* Required Visible Notice */}
            <div className="flex items-start gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Pago manual verificado por el equipo. Recibirás tu código de activación tras confirmar la transferencia.
              </p>
            </div>
          </section>

          {/* Activation Code Input */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131A24]">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Código de activación
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Introduce el código XXXX-XXXX que recibiste tras verificar tu pago.
            </p>

            <form onSubmit={handleActivate} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="activation-code"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Código
                </label>
                <input
                  id="activation-code"
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(formatActivationInput(e.target.value));
                    if (validationError) setValidationError('');
                  }}
                  placeholder="XXXX-XXXX"
                  maxLength={9}
                  autoCapitalize="characters"
                  autoComplete="off"
                  className="mt-1.5 min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-center font-mono text-lg font-semibold tracking-widest text-slate-900 uppercase placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              {validationError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {validationError}
                </p>
              )}

              <button
                type="submit"
                className="min-h-[48px] w-full rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                Activar Premium
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
