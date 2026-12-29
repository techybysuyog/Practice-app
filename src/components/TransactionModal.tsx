import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  FIELD_LIMITS,
  type CurrencyCode,
  type IngredientGroup,
  type LedgerTransaction,
  type PaymentMethod,
  type TransactionCategory,
  type TransactionDraft,
  type TransactionType,
} from '../types/bakery';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  INGREDIENT_GROUPS,
  INGREDIENT_GROUP_LABELS,
  PAYMENT_METHOD_LABELS,
  getTodayISO,
} from '../lib/format';
import { validateTransactionDraft } from '../lib/validation';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  currency: CurrencyCode;
  defaultType: TransactionType;
  editing: LedgerTransaction | null;
  onSave: (draft: TransactionDraft, editingId: string | null) => Promise<void>;
}

export function TransactionModal({
  open,
  onClose,
  currency,
  defaultType,
  editing,
  onSave,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [category, setCategory] = useState<TransactionCategory>(
    defaultType === 'income' ? 'counter_sales' : 'ingredients'
  );
  const [date, setDate] = useState(getTodayISO());
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [ingredientGroup, setIngredientGroup] = useState<IngredientGroup>('flour_grains');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [vendor, setVendor] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setType(editing.type);
      setCategory(editing.category);
      setDate(editing.date);
      setTitle(editing.title);
      setAmount(String(editing.amount));
      setIngredientGroup(
        editing.ingredientGroup === 'none' ? 'flour_grains' : editing.ingredientGroup
      );
      setQuantity(editing.quantity > 0 ? String(editing.quantity) : '');
      setUnit(editing.unit);
      setUnitCost(editing.unitCost > 0 ? String(editing.unitCost) : '');
      setVendor(editing.vendor);
      setPaymentMethod(editing.paymentMethod);
      setNotes(editing.notes);
    } else {
      setType(defaultType);
      setCategory(defaultType === 'income' ? 'counter_sales' : 'ingredients');
      setDate(getTodayISO());
      setTitle('');
      setAmount('');
      setIngredientGroup('flour_grains');
      setQuantity('');
      setUnit(defaultType === 'income' ? 'orders' : 'kg');
      setUnitCost('');
      setVendor('');
      setPaymentMethod('card');
      setNotes('');
    }
  }, [open, editing, defaultType]);

  if (!open) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function handleTypeSwitch(nextType: TransactionType) {
    setType(nextType);
    setCategory(nextType === 'income' ? 'counter_sales' : 'ingredients');
    if (!editing) {
      setUnit(nextType === 'income' ? 'orders' : 'kg');
    }
  }

  function handleQuantityOrUnitChange(nextQty: string, nextUnitCost: string) {
    setQuantity(nextQty);
    setUnitCost(nextUnitCost);
    const q = parseFloat(nextQty);
    const u = parseFloat(nextUnitCost);
    if (Number.isFinite(q) && q > 0 && Number.isFinite(u) && u > 0) {
      setAmount((Math.round(q * u * 100) / 100).toFixed(2));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const draft: TransactionDraft = {
      type,
      category,
      date,
      amount: parseFloat(amount),
      title,
      ingredientGroup: type === 'expense' && category === 'ingredients' ? ingredientGroup : 'none',
      quantity: quantity === '' ? 0 : parseFloat(quantity),
      unit,
      unitCost: unitCost === '' ? 0 : parseFloat(unitCost),
      vendor,
      paymentMethod,
      notes,
    };

    const validated = validateTransactionDraft(draft);
    if (validated.error) {
      setError(validated.error);
      return;
    }

    setSaving(true);
    try {
      await onSave(validated.clean, editing ? editing.id : null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-modal-title"
        className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-[#E4DFD5] rounded-xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4DFD5]">
          <h2 id="tx-modal-title" className="font-display text-xl font-semibold text-[#14231F]">
            {editing ? 'Edit entry' : 'Add ledger entry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#5A645F] hover:text-[#14231F] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Type segmented toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#EAE6DC] rounded-lg">
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`h-9 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                type === 'income'
                  ? 'bg-[#0F766E] text-white shadow-xs'
                  : 'text-[#4A5550] hover:text-[#14231F]'
              }`}
            >
              Income / Sale
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`h-9 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                type === 'expense'
                  ? 'bg-[#C27803] text-white shadow-xs'
                  : 'text-[#4A5550] hover:text-[#14231F]'
              }`}
            >
              Expense / Cost
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-[#14231F] mb-1.5">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#D4CEC2] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#14231F] mb-1.5">Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full h-10 px-3 font-mono text-sm bg-white border border-[#D4CEC2] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32]"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-[#14231F] mb-1.5">Description</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={FIELD_LIMITS.TITLE_MAX}
              placeholder={
                type === 'income'
                  ? 'e.g. Morning counter & pastry sales'
                  : 'e.g. Organic T65 bread flour'
              }
              required
              className="w-full h-10 px-3 text-sm bg-white border border-[#D4CEC2] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32]"
            />
          </label>

          {type === 'expense' && category === 'ingredients' && (
            <label className="block">
              <span className="block text-xs font-medium text-[#14231F] mb-1.5">
                Ingredient group
              </span>
              <select
                value={ingredientGroup}
                onChange={(e) => setIngredientGroup(e.target.value as IngredientGroup)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#D4CEC2] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32]"
              >
                {INGREDIENT_GROUPS.map((grp) => (
                  <option key={grp} value={grp}>
                    {INGREDIENT_GROUP_LABELS[grp]}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* Optional qty * unit cost helper */}
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 mb-1.5">Quantity</span>
              <input
                type="number"
                step="any"
                min="0"
                max={FIELD_LIMITS.QUANTITY_MAX}
                value={quantity}
                onChange={(e) => handleQuantityOrUnitChange(e.target.value, unitCost)}
                placeholder="0"
                className="w-full h-10 px-3 font-mono text-sm tabular-nums bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 mb-1.5">Unit</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.UNIT_MAX}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder={type === 'income' ? 'orders' : 'kg'}
                className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                {type === 'income' ? 'Avg ticket' : 'Unit cost'} ({currency})
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                max={FIELD_LIMITS.UNIT_COST_MAX}
                value={unitCost}
                onChange={(e) => handleQuantityOrUnitChange(quantity, e.target.value)}
                placeholder="0.00"
                className="w-full h-10 px-3 font-mono text-sm tabular-nums bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                Total amount ({currency})
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={FIELD_LIMITS.AMOUNT_MAX}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                placeholder="0.00"
                className="w-full h-10 px-3 font-mono text-sm font-medium tabular-nums bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 mb-1.5">Payment method</span>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
              >
                {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                  <option key={method} value={method}>
                    {PAYMENT_METHOD_LABELS[method]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 mb-1.5">
              {type === 'income' ? 'Customer / Channel' : 'Supplier / Payee'}
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.VENDOR_MAX}
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder={type === 'income' ? 'e.g. Walk-in counter' : 'e.g. Central Milling'}
              className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 mb-1.5">Notes</span>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional batch details, weather note, or invoice ref"
              className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
            />
          </label>

          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 text-sm font-medium text-[#5A645F] hover:bg-[#F4F2EE] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 text-sm font-medium text-white bg-[#1A3A32] rounded-lg hover:bg-[#122A24] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
