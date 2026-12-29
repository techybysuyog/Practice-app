import type { Timestamp } from 'firebase/firestore';

// Blueprint validation constants (synced verbatim with firebase-blueprint.json & firestore.rules)
export const FIELD_LIMITS = {
  ID_MAX: 128,
  BAKERY_NAME_MIN: 1,
  BAKERY_NAME_MAX: 80,
  TITLE_MIN: 1,
  TITLE_MAX: 120,
  UNIT_MAX: 20,
  VENDOR_MAX: 80,
  NOTES_MAX: 300,
  INGREDIENT_NAME_MIN: 1,
  INGREDIENT_NAME_MAX: 80,
  SUPPLIER_MAX: 80,
  AMOUNT_MAX: 1_000_000,
  UNIT_COST_MAX: 100_000,
  QUANTITY_MAX: 100_000,
  OVERHEAD_MAX: 500_000,
  TARGET_FOOD_COST_MIN: 5,
  TARGET_FOOD_COST_MAX: 80,
} as const;

export const PATTERNS = {
  ID: /^[a-zA-Z0-9_-]+$/,
  DATE: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD' | 'JPY';
export type TransactionType = 'income' | 'expense';
export type IncomeCategory =
  | 'counter_sales'
  | 'wholesale'
  | 'custom_orders'
  | 'coffee_beverages'
  | 'other_income';
export type ExpenseCategory =
  | 'ingredients'
  | 'packaging'
  | 'labor'
  | 'utilities'
  | 'rent'
  | 'equipment'
  | 'other_expense';
export type TransactionCategory = IncomeCategory | ExpenseCategory;

export type IngredientGroup =
  | 'flour_grains'
  | 'dairy_eggs'
  | 'sugars_chocolate'
  | 'produce_nuts'
  | 'yeast_spices';

export type TransactionIngredientGroup = IngredientGroup | 'none';
export type PaymentMethod = 'card' | 'cash' | 'bank_transfer' | 'invoice';

export interface BakerySettings {
  ownerId: string;
  bakeryName: string;
  currency: CurrencyCode;
  targetFoodCostPct: number;
  monthlyFixedOverhead: number;
  demoSeeded: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface LedgerTransaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  category: TransactionCategory;
  date: string; // YYYY-MM-DD
  amount: number;
  title: string;
  ingredientGroup: TransactionIngredientGroup;
  quantity: number;
  unit: string;
  unitCost: number;
  vendor: string;
  paymentMethod: PaymentMethod;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TransactionDraft {
  type: TransactionType;
  category: TransactionCategory;
  date: string;
  amount: number;
  title: string;
  ingredientGroup: TransactionIngredientGroup;
  quantity: number;
  unit: string;
  unitCost: number;
  vendor: string;
  paymentMethod: PaymentMethod;
  notes: string;
}

export interface IngredientItem {
  id: string;
  ownerId: string;
  name: string;
  group: IngredientGroup;
  supplier: string;
  unit: string;
  unitPrice: number;
  previousUnitPrice: number;
  parLevel: number;
  currentStock: number;
  lastPurchasedDate: string; // YYYY-MM-DD
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface IngredientDraft {
  name: string;
  group: IngredientGroup;
  supplier: string;
  unit: string;
  unitPrice: number;
  previousUnitPrice: number;
  parLevel: number;
  currentStock: number;
  lastPurchasedDate: string;
}

export type AppView = 'dashboard' | 'income' | 'expenses' | 'ingredients' | 'settings';
export type DateRangeKey = '7d' | '14d' | '30d' | '90d';
