import type {
  DateRangeKey,
  IngredientGroup,
  IngredientItem,
  LedgerTransaction,
  TransactionCategory,
} from '../types/bakery';
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  INGREDIENT_GROUP_COLORS,
  INGREDIENT_GROUP_LABELS,
  formatShortDate,
  getOffsetDateISO,
} from './format';

export const DATE_RANGE_DAYS: Record<DateRangeKey, number> = {
  '7d': 7,
  '14d': 14,
  '30d': 30,
  '90d': 90,
};

export interface DailySeriesPoint {
  date: string;
  label: string;
  income: number;
  expenses: number;
  ingredients: number;
  net: number;
}

export interface CategoryBreakdownItem {
  category: TransactionCategory;
  label: string;
  amount: number;
  sharePct: number;
  color: string;
  count: number;
}

export interface IngredientGroupBreakdownItem {
  group: IngredientGroup;
  label: string;
  amount: number;
  sharePct: number;
  color: string;
  count: number;
}

export interface PeriodSummary {
  totalIncome: number;
  totalExpenses: number;
  ingredientCost: number;
  otherExpenses: number;
  netProfit: number;
  profitMarginPct: number;
  foodCostPct: number;
  avgDailySales: number;
  activeDays: number;
  incomeCount: number;
  expenseCount: number;
  lowStockCount: number;
}

export function filterTransactionsByRange(
  transactions: LedgerTransaction[],
  range: DateRangeKey
): LedgerTransaction[] {
  const days = DATE_RANGE_DAYS[range];
  const cutoff = getOffsetDateISO(days - 1);
  return transactions.filter((t) => t.date >= cutoff);
}

export function computePeriodSummary(
  transactions: LedgerTransaction[],
  ingredients: IngredientItem[],
  range: DateRangeKey
): PeriodSummary {
  let totalIncome = 0;
  let totalExpenses = 0;
  let ingredientCost = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  const salesDays = new Set<string>();

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
      incomeCount += 1;
      salesDays.add(tx.date);
    } else {
      totalExpenses += tx.amount;
      expenseCount += 1;
      if (tx.category === 'ingredients') {
        ingredientCost += tx.amount;
      }
    }
  }

  const netProfit = totalIncome - totalExpenses;
  const profitMarginPct = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;
  const foodCostPct = totalIncome > 0 ? (ingredientCost / totalIncome) * 100 : 0;
  const activeDays = salesDays.size;
  const avgDailySales =
    activeDays > 0 ? totalIncome / activeDays : totalIncome / DATE_RANGE_DAYS[range];
  const lowStockCount = ingredients.filter((i) => i.currentStock < i.parLevel).length;

  return {
    totalIncome,
    totalExpenses,
    ingredientCost,
    otherExpenses: Math.max(0, totalExpenses - ingredientCost),
    netProfit,
    profitMarginPct,
    foodCostPct,
    avgDailySales,
    activeDays,
    incomeCount,
    expenseCount,
    lowStockCount,
  };
}

export function buildDailySeries(
  transactions: LedgerTransaction[],
  range: DateRangeKey
): DailySeriesPoint[] {
  const days = DATE_RANGE_DAYS[range];
  const buckets = new Map<string, DailySeriesPoint>();

  for (let i = days - 1; i >= 0; i -= 1) {
    const iso = getOffsetDateISO(i);
    buckets.set(iso, {
      date: iso,
      label: formatShortDate(iso),
      income: 0,
      expenses: 0,
      ingredients: 0,
      net: 0,
    });
  }

  for (const tx of transactions) {
    const point = buckets.get(tx.date);
    if (!point) continue;
    if (tx.type === 'income') {
      point.income += tx.amount;
    } else {
      point.expenses += tx.amount;
      if (tx.category === 'ingredients') {
        point.ingredients += tx.amount;
      }
    }
    point.net = point.income - point.expenses;
  }

  return Array.from(buckets.values());
}

export function buildCategoryBreakdown(
  transactions: LedgerTransaction[],
  type: 'income' | 'expense'
): CategoryBreakdownItem[] {
  const map = new Map<TransactionCategory, { amount: number; count: number }>();
  let total = 0;

  for (const tx of transactions) {
    if (tx.type !== type) continue;
    total += tx.amount;
    const prev = map.get(tx.category) || { amount: 0, count: 0 };
    map.set(tx.category, { amount: prev.amount + tx.amount, count: prev.count + 1 });
  }

  return Array.from(map.entries())
    .map(([category, { amount, count }]) => ({
      category,
      label: CATEGORY_LABELS[category],
      amount,
      sharePct: total > 0 ? (amount / total) * 100 : 0,
      color: CATEGORY_COLORS[category],
      count,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function buildIngredientGroupBreakdown(
  transactions: LedgerTransaction[]
): IngredientGroupBreakdownItem[] {
  const map = new Map<IngredientGroup, { amount: number; count: number }>();
  let total = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense' || tx.category !== 'ingredients') continue;
    const group: IngredientGroup =
      tx.ingredientGroup === 'none' ? 'yeast_spices' : tx.ingredientGroup;
    total += tx.amount;
    const prev = map.get(group) || { amount: 0, count: 0 };
    map.set(group, { amount: prev.amount + tx.amount, count: prev.count + 1 });
  }

  return Array.from(map.entries())
    .map(([group, { amount, count }]) => ({
      group,
      label: INGREDIENT_GROUP_LABELS[group],
      amount,
      sharePct: total > 0 ? (amount / total) * 100 : 0,
      color: INGREDIENT_GROUP_COLORS[group],
      count,
    }))
    .sort((a, b) => b.amount - a.amount);
}
