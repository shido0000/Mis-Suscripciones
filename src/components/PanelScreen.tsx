import { useMemo, useState } from 'react';
import { BellRing, ChevronRight, Plus, Search, X } from 'lucide-react';
import type { Category, CurrencyCode, Subscription } from '../types';
import {
  CATEGORIES,
  CATEGORY_COLORS,
  FREE_SUBSCRIPTION_LIMIT,
  FREQUENCY_LABELS,
  formatCurrency,
  formatDaysUntil,
  formatShortDate,
  getDaysUntil,
  getInitial,
  toMonthlyEquivalent,
} from '../lib/subscriptions';

interface PanelScreenProps {
  subscriptions: Subscription[];
  currency: CurrencyCode;
  isPremium: boolean;
  reminderDays: number;
  onAddNew: () => void;
  onEdit: (subscription: Subscription) => void;
  onOpenPremium: () => void;
}

export function PanelScreen({
  subscriptions,
  currency,
  isPremium,
  reminderDays,
  onAddNew,
  onEdit,
  onOpenPremium,
}: PanelScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'Todas'>('Todas');

  const activeSubscriptions = useMemo(
    () =>
      subscriptions
        .filter((s) => s.active)
        .sort((a, b) => getDaysUntil(a.nextBillingDate) - getDaysUntil(b.nextBillingDate)),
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

  const annualTotal = monthlyTotal * 12;

  const upcomingAlerts = useMemo(
    () =>
      activeSubscriptions.filter((sub) => {
        const days = getDaysUntil(sub.nextBillingDate);
        return days >= 0 && days <= reminderDays;
      }),
    [activeSubscriptions, reminderDays]
  );

  const categoryTotals = useMemo(() => {
    const map = new Map<Category, number>();
    for (const cat of CATEGORIES) {
      map.set(cat, 0);
    }
    for (const sub of activeSubscriptions) {
      map.set(
        sub.category,
        (map.get(sub.category) ?? 0) + toMonthlyEquivalent(sub.price, sub.frequency)
      );
    }
    return CATEGORIES.map((cat) => ({
      category: cat,
      amount: map.get(cat) ?? 0,
      color: CATEGORY_COLORS[cat],
    }));
  }, [activeSubscriptions]);

  const maxCategoryAmount = useMemo(
    () => Math.max(...categoryTotals.map((c) => c.amount), 1),
    [categoryTotals]
  );

  const filteredSubscriptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return activeSubscriptions.filter((sub) => {
      const matchesCategory =
        selectedCategory === 'Todas' || sub.category === selectedCategory;
      const matchesSearch =
        !query ||
        sub.name.toLowerCase().includes(query) ||
        sub.category.toLowerCase().includes(query) ||
        sub.note.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [activeSubscriptions, searchQuery, selectedCategory]);

  const nextCharge = activeSubscriptions[0];
  const atFreeLimit = !isPremium && activeSubscriptions.length >= FREE_SUBSCRIPTION_LIMIT;

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Panel de gastos
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {activeSubscriptions.length}{' '}
            {activeSubscriptions.length === 1 ? 'suscripción activa' : 'suscripciones activas'}
            {!isPremium && (
              <>
                {' '}
                <span aria-hidden="true">·</span> Plan gratis ({activeSubscriptions.length}/
                {FREE_SUBSCRIPTION_LIMIT})
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={atFreeLimit ? onOpenPremium : onAddNew}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {atFreeLimit ? 'Desbloquear más en Premium' : 'Añadir suscripción'}
        </button>
      </div>

      {/* Top Grid: Summary Hero Card + Category Bar Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Big Total Card */}
        <section
          aria-label="Resumen de gasto total"
          className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131A24]"
        >
          <div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Gasto mensual equivalente
            </p>
            <p className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums sm:text-5xl">
              {formatCurrency(monthlyTotal, currency)}
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Incluye cobros trimestrales y anuales prorrateados al mes.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total anual
              </p>
              <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums sm:text-2xl">
                {formatCurrency(annualTotal, currency)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Próximo cobro
              </p>
              <p className="mt-1 truncate font-display text-xl font-bold text-teal-700 dark:text-teal-400 tabular-nums sm:text-2xl">
                {nextCharge ? formatDaysUntil(getDaysUntil(nextCharge.nextBillingDate)) : '—'}
              </p>
              {nextCharge && (
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                  {nextCharge.name}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Category Bar Chart */}
        <section
          aria-label="Gasto mensual por categoría"
          className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131A24]"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Gasto por categoría
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Equivalente mensual
            </span>
          </div>

          <div className="mt-5 grid grid-cols-6 items-end gap-2 sm:gap-4" role="img" aria-label="Gráfico de barras de gasto mensual por categoría">
            {categoryTotals.map(({ category, amount, color }) => {
              const heightPct = amount > 0 ? Math.max((amount / maxCategoryAmount) * 100, 10) : 0;
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() =>
                    setSelectedCategory((prev) => (prev === category ? 'Todas' : category))
                  }
                  className={`group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 rounded-lg p-1 transition-colors ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-slate-800/80'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                  title={`Filtrar por ${category}: ${formatCurrency(amount, currency)} al mes`}
                >
                  <span className="mb-2 text-[11px] font-medium text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                    {amount > 0 ? Math.round(amount).toString() : '0'}
                  </span>
                  <div className="flex h-32 w-full max-w-[44px] items-end justify-center rounded-lg bg-slate-100 dark:bg-slate-800/60 overflow-hidden sm:h-36">
                    <div
                      className="w-full rounded-t-lg transition-all duration-300"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: amount > 0 ? color : 'transparent',
                        opacity:
                          selectedCategory === 'Todas' || selectedCategory === category ? 1 : 0.35,
                      }}
                    />
                  </div>
                  <span className="mt-2.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate max-w-full">
                    {category}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Upcoming Renewal Visual Reminder (<= reminderDays) */}
      {upcomingAlerts.length > 0 && (
        <section
          aria-label="Recordatorios de cobro próximo"
          className="rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-4 dark:border-amber-900/60 dark:bg-amber-950/30"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <BellRing
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                  {upcomingAlerts.length === 1
                    ? `1 cobro en los próximos ${reminderDays} días`
                    : `${upcomingAlerts.length} cobros en los próximos ${reminderDays} días`}
                </p>
                <p className="mt-0.5 text-sm text-amber-900/80 dark:text-amber-300/90">
                  {upcomingAlerts
                    .map(
                      (sub) =>
                        `${sub.name} (${formatCurrency(sub.price, currency)}, ${formatDaysUntil(
                          getDaysUntil(sub.nextBillingDate)
                        )})`
                    )
                    .join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* List Section with Search & Category Filter */}
      <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131A24] overflow-hidden">
        <div className="border-b border-slate-100 p-4 dark:border-slate-800 sm:p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Próximos cobros
            </h2>

            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar suscripción o nota..."
                aria-label="Buscar suscripciones"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-teal-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Category Filter Strip */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            role="tablist"
            aria-label="Filtrar por categoría"
          >
            {(['Todas', ...CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[38px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Subscriptions Rows */}
        {filteredSubscriptions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-medium text-slate-900 dark:text-slate-100">
              {activeSubscriptions.length === 0
                ? 'Aún no tienes suscripciones activas'
                : 'No se encontraron suscripciones con esos filtros'}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {activeSubscriptions.length === 0
                ? 'Añade tu primera suscripción para ver el total mensual y recibir avisos de cobro.'
                : 'Prueba con otro nombre o selecciona "Todas" en las categorías.'}
            </p>
            {activeSubscriptions.length === 0 ? (
              <button
                type="button"
                onClick={onAddNew}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
              >
                <Plus className="h-4 w-4" />
                Añadir suscripción
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Todas');
                }}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Mostrar todas
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredSubscriptions.map((sub) => {
              const days = getDaysUntil(sub.nextBillingDate);
              const isUrgent = days >= 0 && days <= reminderDays;
              const isOverdue = days < 0;
              const monthlyEq = toMonthlyEquivalent(sub.price, sub.frequency);

              return (
                <li key={sub.id}>
                  <button
                    type="button"
                    onClick={() => onEdit(sub)}
                    className="flex min-h-[72px] w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-slate-800/50 dark:active:bg-slate-800 sm:gap-4 sm:px-5"
                  >
                    {/* Colored initial circle */}
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-base font-bold text-white"
                      style={{ backgroundColor: sub.color }}
                      aria-hidden="true"
                    >
                      {getInitial(sub.name)}
                    </div>

                    {/* Title + unboxed metadata */}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {sub.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        <span>{sub.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{FREQUENCY_LABELS[sub.frequency]}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{formatShortDate(sub.nextBillingDate)}</span>
                      </p>
                    </div>

                    {/* Price & "en X días" */}
                    <div className="shrink-0 text-right">
                      <p className="font-display text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatCurrency(sub.price, currency)}
                      </p>
                      <p
                        className={`mt-0.5 text-xs font-medium tabular-nums ${
                          isOverdue
                            ? 'text-rose-600 dark:text-rose-400'
                            : isUrgent
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isUrgent ? `Aviso: ${formatDaysUntil(days)}` : formatDaysUntil(days)}
                        {sub.frequency !== 'mensual' && (
                          <span className="hidden sm:inline text-slate-400 dark:text-slate-500">
                            {' '}
                            · {formatCurrency(monthlyEq, currency)}/mes
                          </span>
                        )}
                      </p>
                    </div>

                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
