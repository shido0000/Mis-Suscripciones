import type { BillingFrequency, Category, CurrencyCode, Subscription } from '../types';

export const FREE_SUBSCRIPTION_LIMIT = 5;

export const CATEGORIES: Category[] = [
  'Streaming',
  'Música',
  'Deporte',
  'Software',
  'Prensa',
  'Otros',
];

export const CATEGORY_COLORS: Record<Category, string> = {
  Streaming: '#E05A5A',
  Música: '#2B9E70',
  Deporte: '#D9822B',
  Software: '#4A7BD0',
  Prensa: '#7C65C9',
  Otros: '#64748B',
};

export const COLOR_SWATCHES: string[] = [
  '#E05A5A',
  '#2B9E70',
  '#D9822B',
  '#4A7BD0',
  '#7C65C9',
  '#0F766E',
  '#D45D8B',
  '#64748B',
];

export const FREQUENCY_LABELS: Record<BillingFrequency, string> = {
  mensual: 'Mensual',
  trimestral: 'Trimestral',
  anual: 'Anual',
};

export const FREQUENCY_SHORT: Record<BillingFrequency, string> = {
  mensual: 'mes',
  trimestral: 'trim.',
  anual: 'año',
};

export function toMonthlyEquivalent(price: number, frequency: BillingFrequency): number {
  if (!Number.isFinite(price) || price < 0) return 0;
  switch (frequency) {
    case 'mensual':
      return price;
    case 'trimestral':
      return price / 3;
    case 'anual':
      return price / 12;
  }
}

export function toAnnualEquivalent(price: number, frequency: BillingFrequency): number {
  if (!Number.isFinite(price) || price < 0) return 0;
  switch (frequency) {
    case 'mensual':
      return price * 12;
    case 'trimestral':
      return price * 4;
    case 'anual':
      return price;
  }
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === 'CUP') {
    return `${new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe)} CUP`;
  }
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToToday(days: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return toLocalDateString(d);
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const target = parseLocalDate(dateStr);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDaysUntil(days: number): string {
  if (days < 0) {
    const abs = Math.abs(days);
    return abs === 1 ? 'hace 1 día' : `hace ${abs} días`;
  }
  if (days === 0) return 'hoy';
  if (days === 1) return 'en 1 día';
  return `en ${days} días`;
}

export function formatShortDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0].toUpperCase() : 'S';
}

export function createSeedSubscriptions(): Subscription[] {
  return [
    {
      id: 'sub-1',
      name: 'Spotify Duo',
      price: 14.99,
      frequency: 'mensual',
      nextBillingDate: addDaysToToday(2),
      category: 'Música',
      color: CATEGORY_COLORS['Música'],
      note: 'Plan compartido en casa',
      active: true,
    },
    {
      id: 'sub-2',
      name: 'Netflix Estándar',
      price: 15.49,
      frequency: 'mensual',
      nextBillingDate: addDaysToToday(6),
      category: 'Streaming',
      color: CATEGORY_COLORS['Streaming'],
      note: 'Sin anuncios, Full HD',
      active: true,
    },
    {
      id: 'sub-3',
      name: 'El País Digital',
      price: 11.0,
      frequency: 'mensual',
      nextBillingDate: addDaysToToday(1),
      category: 'Prensa',
      color: CATEGORY_COLORS['Prensa'],
      note: 'Lectura diaria y boletines',
      active: true,
    },
    {
      id: 'sub-4',
      name: 'Club Atlético Fit',
      price: 105.0,
      frequency: 'trimestral',
      nextBillingDate: addDaysToToday(18),
      category: 'Deporte',
      color: CATEGORY_COLORS['Deporte'],
      note: 'Cuota trimestral con acceso a piscina',
      active: true,
    },
    {
      id: 'sub-5',
      name: 'Adobe Creative Cloud',
      price: 239.88,
      frequency: 'anual',
      nextBillingDate: addDaysToToday(42),
      category: 'Software',
      color: CATEGORY_COLORS['Software'],
      note: 'Licencia anual de fotografía y diseño',
      active: true,
    },
    {
      id: 'sub-6',
      name: 'Almacenamiento Nube',
      price: 9.99,
      frequency: 'mensual',
      nextBillingDate: addDaysToToday(12),
      category: 'Otros',
      color: CATEGORY_COLORS['Otros'],
      note: 'Cancelada tras limpiar archivos duplicados',
      active: false,
      canceledAt: new Date(Date.now() - 86400000 * 9).toISOString(),
      canceledSavedAmount: 9.99,
    },
  ];
}

export function generateSummaryText(
  subscriptions: Subscription[],
  totalSaved: number,
  currency: CurrencyCode
): string {
  const active = subscriptions
    .filter((s) => s.active)
    .sort((a, b) => getDaysUntil(a.nextBillingDate) - getDaysUntil(b.nextBillingDate));
  const inactive = subscriptions.filter((s) => !s.active);

  const monthlyTotal = active.reduce(
    (sum, s) => sum + toMonthlyEquivalent(s.price, s.frequency),
    0
  );
  const annualTotal = monthlyTotal * 12;

  const lines: string[] = [];
  lines.push('RESUMEN - MIS SUSCRIPCIONES');
  lines.push(`Fecha: ${new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' }).format(new Date())}`);
  lines.push('----------------------------------------');
  lines.push(`Gasto mensual equivalente: ${formatCurrency(monthlyTotal, currency)}`);
  lines.push(`Gasto anual estimado:      ${formatCurrency(annualTotal, currency)}`);
  lines.push(`Ahorro acumulado:          ${formatCurrency(totalSaved, currency)}`);
  lines.push('');

  lines.push(`SUSCRIPCIONES ACTIVAS (${active.length})`);
  if (active.length === 0) {
    lines.push('  Sin suscripciones activas.');
  } else {
    for (const sub of active) {
      const days = getDaysUntil(sub.nextBillingDate);
      const eq = toMonthlyEquivalent(sub.price, sub.frequency);
      const eqSuffix =
        sub.frequency === 'mensual'
          ? ''
          : ` (${formatCurrency(eq, currency)}/mes eq.)`;
      lines.push(
        `  - ${sub.name} [${sub.category}]: ${formatCurrency(sub.price, currency)} ${FREQUENCY_LABELS[sub.frequency]}${eqSuffix} · Próximo cobro: ${formatShortDate(sub.nextBillingDate)} (${formatDaysUntil(days)})`
      );
      if (sub.note.trim()) {
        lines.push(`    Nota: ${sub.note.trim()}`);
      }
    }
  }

  lines.push('');
  lines.push('GASTO MENSUAL POR CATEGORÍA');
  for (const cat of CATEGORIES) {
    const catTotal = active
      .filter((s) => s.category === cat)
      .reduce((sum, s) => sum + toMonthlyEquivalent(s.price, s.frequency), 0);
    if (catTotal > 0) {
      lines.push(`  - ${cat}: ${formatCurrency(catTotal, currency)}/mes`);
    }
  }

  if (inactive.length > 0) {
    lines.push('');
    lines.push(`SUSCRIPCIONES CANCELADAS (${inactive.length})`);
    for (const sub of inactive) {
      lines.push(
        `  - ${sub.name} [${sub.category}]: ${formatCurrency(sub.canceledSavedAmount ?? sub.price, currency)} (${FREQUENCY_LABELS[sub.frequency]})`
      );
    }
  }

  lines.push('');
  lines.push('Generado localmente con Mis Suscripciones.');
  return lines.join('\n');
}
