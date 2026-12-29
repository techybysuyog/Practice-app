import type {
  CurrencyCode,
  ExpenseCategory,
  IncomeCategory,
  IngredientGroup,
  LedgerTransaction,
  PaymentMethod,
  TransactionCategory,
  TransactionIngredientGroup,
} from '../types/bakery';

export const CURRENCIES: { code: CurrencyCode; label: string }[] = [
  { code: 'INR', label: 'INR (₹)' },
  { code: 'USD', label: 'USD ($)' },
  { code: 'EUR', label: 'EUR (€)' },
  { code: 'GBP', label: 'GBP (£)' },
  { code: 'CAD', label: 'CAD (C$)' },
  { code: 'AUD', label: 'AUD (A$)' },
  { code: 'JPY', label: 'JPY (¥)' },
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'counter_sales',
  'wholesale',
  'custom_orders',
  'coffee_beverages',
  'other_income',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'ingredients',
  'packaging',
  'labor',
  'utilities',
  'rent',
  'equipment',
  'other_expense',
];

export const INGREDIENT_GROUPS: IngredientGroup[] = [
  'flour_grains',
  'dairy_eggs',
  'sugars_chocolate',
  'produce_nuts',
  'yeast_spices',
];

export const CATEGORY_LABELS: Record<TransactionCategory, string> = {
  counter_sales: 'Counter Sales',
  wholesale: 'Wholesale',
  custom_orders: 'Custom Orders',
  coffee_beverages: 'Coffee & Drinks',
  other_income: 'Other Income',
  ingredients: 'Ingredients',
  packaging: 'Packaging',
  labor: 'Labor & Wages',
  utilities: 'Utilities',
  rent: 'Rent & Lease',
  equipment: 'Equipment',
  other_expense: 'Other Expense',
};

export const CATEGORY_COLORS: Record<TransactionCategory, string> = {
  counter_sales: '#0F766E',
  wholesale: '#1A5D57',
  custom_orders: '#2C7A68',
  coffee_beverages: '#4B8B71',
  other_income: '#69997F',
  ingredients: '#C27803',
  packaging: '#3B556E',
  labor: '#334155',
  utilities: '#52657A',
  rent: '#14231F',
  equipment: '#6B7280',
  other_expense: '#8D897F',
};

export const INGREDIENT_GROUP_LABELS: Record<TransactionIngredientGroup, string> = {
  flour_grains: 'Flour & Grains',
  dairy_eggs: 'Dairy & Eggs',
  sugars_chocolate: 'Sugars & Chocolate',
  produce_nuts: 'Produce & Nuts',
  yeast_spices: 'Yeast & Spices',
  none: '—',
};

export const INGREDIENT_GROUP_COLORS: Record<IngredientGroup, string> = {
  flour_grains: '#C27803',
  dairy_eggs: '#D97706',
  sugars_chocolate: '#7C3E12',
  produce_nuts: '#0F766E',
  yeast_spices: '#5A645F',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: 'Card / UPI',
  cash: 'Cash',
  bank_transfer: 'Bank Transfer',
  invoice: 'Invoice',
};

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const isWhole = currency === 'JPY';
  const locale = currency === 'INR' ? 'en-IN' : undefined;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(amount);
}

export function formatCompactCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  if (currency === 'INR') {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(1)}Cr`;
    if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
    if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1)}k`;
    return `${sign}₹${Math.round(abs)}`;
  }
  if (Math.abs(amount) >= 1000) {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(amount);
  }
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatShortDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatFullDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function exportTransactionsToCsv(
  transactions: LedgerTransaction[],
  filename = 'crumb-and-ledger-export.csv'
): void {
  const headers = [
    'Date',
    'Type',
    'Category',
    'Title',
    'Ingredient Group',
    'Quantity',
    'Unit',
    'Unit Cost',
    'Amount',
    'Vendor / Customer',
    'Payment Method',
    'Notes',
  ];
  const rows = transactions.map((t) => [
    t.date,
    t.type,
    CATEGORY_LABELS[t.category],
    t.title,
    INGREDIENT_GROUP_LABELS[t.ingredientGroup],
    t.quantity,
    t.unit,
    t.unitCost,
    t.amount,
    t.vendor,
    PAYMENT_METHOD_LABELS[t.paymentMethod],
    t.notes,
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
