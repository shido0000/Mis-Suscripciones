import { useState, type FormEvent } from 'react';
import { ArrowLeft, Check, Trash2, XCircle } from 'lucide-react';
import type { BillingFrequency, Category, CurrencyCode, Subscription } from '../types';
import {
  CATEGORIES,
  CATEGORY_COLORS,
  COLOR_SWATCHES,
  FREE_SUBSCRIPTION_LIMIT,
  FREQUENCY_LABELS,
  addDaysToToday,
  formatCurrency,
  getInitial,
  toAnnualEquivalent,
  toMonthlyEquivalent,
} from '../lib/subscriptions';

interface EditorScreenProps {
  editing: Subscription | null;
  activeCount: number;
  currency: CurrencyCode;
  isPremium: boolean;
  onSave: (data: Omit<Subscription, 'id' | 'active'>, existingId?: string) => void;
  onCancelSubscription: (sub: Subscription) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
  onOpenPremium: () => void;
}

export function EditorScreen({
  editing,
  activeCount,
  currency,
  isPremium,
  onSave,
  onCancelSubscription,
  onDelete,
  onBack,
  onOpenPremium,
}: EditorScreenProps) {
  const [name, setName] = useState(editing?.name ?? '');
  const [priceText, setPriceText] = useState(editing ? String(editing.price) : '');
  const [frequency, setFrequency] = useState<BillingFrequency>(editing?.frequency ?? 'mensual');
  const [nextBillingDate, setNextBillingDate] = useState(
    editing?.nextBillingDate ?? addDaysToToday(15)
  );
  const [category, setCategory] = useState<Category>(editing?.category ?? 'Streaming');
  const [color, setColor] = useState(editing?.color ?? CATEGORY_COLORS['Streaming']);
  const [note, setNote] = useState(editing?.note ?? '');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isLimitReached = !editing && !isPremium && activeCount >= FREE_SUBSCRIPTION_LIMIT;
  const parsedPrice = Number(priceText.replace(',', '.'));
  const validPrice = Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 0;
  const monthlyPreview = toMonthlyEquivalent(validPrice, frequency);
  const annualPreview = toAnnualEquivalent(validPrice, frequency);

  function handleCategoryChange(nextCat: Category) {
    setCategory(nextCat);
    if (!editing) {
      setColor(CATEGORY_COLORS[nextCat]);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (isLimitReached) {
      onOpenPremium();
      return;
    }
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Introduce el nombre de la suscripción.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Introduce un precio válido mayor que cero.');
      return;
    }
    if (!nextBillingDate) {
      setError('Selecciona la próxima fecha de cobro.');
      return;
    }
    setError('');
    onSave(
      {
        name: cleanName,
        price: Math.round(parsedPrice * 100) / 100,
        frequency,
        nextBillingDate,
        category,
        color,
        note: note.trim(),
      },
      editing?.id
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver al panel"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#131A24] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {editing ? 'Editar suscripción' : 'Añadir suscripción'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {editing
                ? 'Actualiza el precio, la fecha o la categoría.'
                : 'Se guardará localmente en tu dispositivo.'}
            </p>
          </div>
        </div>
      </div>

      {isLimitReached && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/60 dark:bg-amber-950/30">
          <p className="font-display text-base font-semibold text-amber-950 dark:text-amber-200">
            Alcanzaste el límite de {FREE_SUBSCRIPTION_LIMIT} suscripciones del plan gratis
          </p>
          <p className="mt-1 text-sm text-amber-900/80 dark:text-amber-300/90">
            Para añadir suscripciones ilimitadas, exportar tu resumen y configurar recordatorios avanzados, activa Premium.
          </p>
          <button
            type="button"
            onClick={onOpenPremium}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
          >
            Ir a Premium
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A24] sm:p-6"
        >
          {/* Name & Price */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sub-name"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Nombre
              </label>
              <input
                id="sub-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Netflix, Gimnasio, iCloud"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="sub-price"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Precio ({currency})
              </label>
              <input
                id="sub-price"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                placeholder="0.00"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Frequency Segmented Control */}
          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Frecuencia de cobro
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
              {(['mensual', 'trimestral', 'anual'] as BillingFrequency[]).map((freq) => {
                const selected = frequency === freq;
                return (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setFrequency(freq)}
                    className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {FREQUENCY_LABELS[freq]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Next Billing Date & Category */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sub-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Próxima fecha de cobro
              </label>
              <input
                id="sub-date"
                type="date"
                value={nextBillingDate}
                onChange={(e) => setNextBillingDate(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="sub-category"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Categoría
              </label>
              <select
                id="sub-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as Category)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Color Swatches */}
          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Color identificativo
            </span>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {COLOR_SWATCHES.map((swatch) => {
                const selected = color.toLowerCase() === swatch.toLowerCase();
                return (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    aria-label={`Seleccionar color ${swatch}`}
                    aria-pressed={selected}
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                      selected ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-[#131A24]' : ''
                    }`}
                    style={{ backgroundColor: swatch }}
                  >
                    {selected && <Check className="h-5 w-5 text-white" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note */}
          <div>
            <label
              htmlFor="sub-note"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Nota (opcional)
            </label>
            <textarea
              id="sub-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej. Plan familiar, recordar cancelar antes de renovar..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[46px] rounded-xl border border-slate-200 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 order-2 sm:order-1"
            >
              Volver
            </button>

            <button
              type="submit"
              disabled={isLimitReached}
              className="min-h-[46px] rounded-xl bg-teal-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 order-1 sm:order-2"
            >
              {editing ? 'Guardar cambios' : 'Guardar suscripción'}
            </button>
          </div>
        </form>

        {/* Live Preview & Existing Actions */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A24]">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Vista previa
            </p>
            <div className="mt-4 flex items-center gap-3.5">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-display text-lg font-bold text-white"
                style={{ backgroundColor: color }}
              >
                {getInitial(name || 'S')}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                  {name.trim() || 'Nombre de la suscripción'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {category} · {FREQUENCY_LABELS[frequency]}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Al mes</p>
                <p className="mt-0.5 font-display text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(monthlyPreview, currency)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Al año</p>
                <p className="mt-0.5 font-display text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(annualPreview, currency)}
                </p>
              </div>
            </div>
          </div>

          {editing && editing.active && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A24] space-y-3">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Gestionar esta suscripción
              </p>
              <button
                type="button"
                onClick={() => onCancelSubscription(editing)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 text-sm font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300 dark:hover:bg-teal-950/70"
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                He cancelado esta suscripción
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Eliminar registro
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDelete(editing.id)}
                    className="min-h-[44px] flex-1 rounded-xl bg-rose-600 px-3 text-sm font-semibold text-white hover:bg-rose-700"
                  >
                    Confirmar borrado
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
