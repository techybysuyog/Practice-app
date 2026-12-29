import {
  FIELD_LIMITS,
  PATTERNS,
  type BakerySettings,
  type ExpenseCategory,
  type IncomeCategory,
  type IngredientDraft,
  type TransactionDraft,
} from '../types/bakery';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  INGREDIENT_GROUPS,
} from './format';

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function validateTransactionDraft(draft: TransactionDraft): {
  error: string | null;
  clean: TransactionDraft;
} {
  const title = sanitizeText(draft.title, FIELD_LIMITS.TITLE_MAX);
  const unit = sanitizeText(draft.unit, FIELD_LIMITS.UNIT_MAX);
  const vendor = sanitizeText(draft.vendor, FIELD_LIMITS.VENDOR_MAX);
  const notes = sanitizeText(draft.notes, FIELD_LIMITS.NOTES_MAX);

  if (title.length < FIELD_LIMITS.TITLE_MIN) {
    return { error: 'Enter a brief description for this entry.', clean: draft };
  }
  if (!PATTERNS.DATE.test(draft.date)) {
    return { error: 'Pick a valid date (YYYY-MM-DD).', clean: draft };
  }
  if (!Number.isFinite(draft.amount) || draft.amount <= 0 || draft.amount > FIELD_LIMITS.AMOUNT_MAX) {
    return { error: 'Enter a valid amount greater than zero.', clean: draft };
  }
  if (
    draft.type === 'income' &&
    !INCOME_CATEGORIES.includes(draft.category as IncomeCategory)
  ) {
    return { error: 'Choose an income category.', clean: draft };
  }
  if (
    draft.type === 'expense' &&
    !EXPENSE_CATEGORIES.includes(draft.category as ExpenseCategory)
  ) {
    return { error: 'Choose an expense category.', clean: draft };
  }

  const quantity = Number.isFinite(draft.quantity)
    ? Math.max(0, Math.min(FIELD_LIMITS.QUANTITY_MAX, Number(draft.quantity)))
    : 0;
  const unitCost = Number.isFinite(draft.unitCost)
    ? Math.max(0, Math.min(FIELD_LIMITS.UNIT_COST_MAX, Number(draft.unitCost)))
    : 0;
  const ingredientGroup =
    draft.type === 'expense' && draft.category === 'ingredients'
      ? INGREDIENT_GROUPS.includes(draft.ingredientGroup as (typeof INGREDIENT_GROUPS)[number])
        ? draft.ingredientGroup
        : 'flour_grains'
      : 'none';

  return {
    error: null,
    clean: {
      type: draft.type,
      category: draft.category,
      date: draft.date,
      amount: Math.round(draft.amount * 100) / 100,
      title,
      ingredientGroup,
      quantity: Math.round(quantity * 100) / 100,
      unit,
      unitCost: Math.round(unitCost * 100) / 100,
      vendor,
      paymentMethod: draft.paymentMethod,
      notes,
    },
  };
}

export function validateIngredientDraft(draft: IngredientDraft): {
  error: string | null;
  clean: IngredientDraft;
} {
  const name = sanitizeText(draft.name, FIELD_LIMITS.INGREDIENT_NAME_MAX);
  const supplier = sanitizeText(draft.supplier, FIELD_LIMITS.SUPPLIER_MAX);
  const unit = sanitizeText(draft.unit, FIELD_LIMITS.UNIT_MAX);

  if (name.length < FIELD_LIMITS.INGREDIENT_NAME_MIN) {
    return { error: 'Enter an ingredient name.', clean: draft };
  }
  if (unit.length < 1) {
    return { error: 'Specify a unit (e.g. kg, L, bag).', clean: draft };
  }
  if (
    !Number.isFinite(draft.unitPrice) ||
    draft.unitPrice <= 0 ||
    draft.unitPrice > FIELD_LIMITS.UNIT_COST_MAX
  ) {
    return { error: 'Enter a valid unit price greater than zero.', clean: draft };
  }
  if (!PATTERNS.DATE.test(draft.lastPurchasedDate)) {
    return { error: 'Select a valid purchase date.', clean: draft };
  }

  return {
    error: null,
    clean: {
      name,
      group: draft.group,
      supplier,
      unit,
      unitPrice: Math.round(draft.unitPrice * 100) / 100,
      previousUnitPrice: Math.max(
        0,
        Math.min(
          FIELD_LIMITS.UNIT_COST_MAX,
          Math.round((Number.isFinite(draft.previousUnitPrice) ? draft.previousUnitPrice : 0) * 100) / 100
        )
      ),
      parLevel: Math.max(
        0,
        Math.min(
          FIELD_LIMITS.QUANTITY_MAX,
          Math.round((Number.isFinite(draft.parLevel) ? draft.parLevel : 0) * 100) / 100
        )
      ),
      currentStock: Math.max(
        0,
        Math.min(
          FIELD_LIMITS.QUANTITY_MAX,
          Math.round((Number.isFinite(draft.currentStock) ? draft.currentStock : 0) * 100) / 100
        )
      ),
      lastPurchasedDate: draft.lastPurchasedDate,
    },
  };
}

export function validateBakeryPreferences(
  prefs: Pick<BakerySettings, 'bakeryName' | 'currency' | 'targetFoodCostPct' | 'monthlyFixedOverhead'>
): {
  error: string | null;
  clean: Pick<BakerySettings, 'bakeryName' | 'currency' | 'targetFoodCostPct' | 'monthlyFixedOverhead'>;
} {
  const bakeryName = sanitizeText(prefs.bakeryName, FIELD_LIMITS.BAKERY_NAME_MAX);
  if (bakeryName.length < FIELD_LIMITS.BAKERY_NAME_MIN) {
    return { error: 'Enter a bakery name.', clean: prefs };
  }
  if (
    !Number.isFinite(prefs.targetFoodCostPct) ||
    prefs.targetFoodCostPct < FIELD_LIMITS.TARGET_FOOD_COST_MIN ||
    prefs.targetFoodCostPct > FIELD_LIMITS.TARGET_FOOD_COST_MAX
  ) {
    return { error: 'Target ingredient cost must be between 5% and 80%.', clean: prefs };
  }
  if (
    !Number.isFinite(prefs.monthlyFixedOverhead) ||
    prefs.monthlyFixedOverhead < 0 ||
    prefs.monthlyFixedOverhead > FIELD_LIMITS.OVERHEAD_MAX
  ) {
    return { error: 'Enter a valid monthly fixed overhead target.', clean: prefs };
  }

  return {
    error: null,
    clean: {
      bakeryName,
      currency: prefs.currency,
      targetFoodCostPct: Math.round(prefs.targetFoodCostPct * 10) / 10,
      monthlyFixedOverhead: Math.round(prefs.monthlyFixedOverhead * 100) / 100,
    },
  };
}
