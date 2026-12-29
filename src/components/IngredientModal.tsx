import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  FIELD_LIMITS,
  type CurrencyCode,
  type IngredientDraft,
  type IngredientGroup,
  type IngredientItem,
} from '../types/bakery';
import {
  INGREDIENT_GROUPS,
  INGREDIENT_GROUP_LABELS,
  formatCurrency,
  getTodayISO,
} from '../lib/format';
import { validateIngredientDraft } from '../lib/validation';

interface IngredientModalProps {
  open: boolean;
  onClose: () => void;
  currency: CurrencyCode;
  mode: 'create' | 'edit' | 'restock';
  item: IngredientItem | null;
  onSave: (draft: IngredientDraft, editingId: string | null) => Promise<void>;
  onRestock: (
    item: IngredientItem,
    params: {
      addedQty: number;
      newUnitPrice: number;
      purchaseDate: string;
      logExpense: boolean;
    }
  ) => Promise<void>;
}

export function IngredientModal({
  open,
  onClose,
  currency,
  mode,
  item,
  onSave,
  onRestock,
}: IngredientModalProps) {
  const [name, setName] = useState('');
  const [group, setGroup] = useState<IngredientGroup>('flour_grains');
  const [supplier, setSupplier] = useState('');
  const [unit, setUnit] = useState('kg');
  const [unitPrice, setUnitPrice] = useState('');
  const [parLevel, setParLevel] = useState('');
  const [currentStock, setCurrentStock] = useState('');
  const [lastPurchasedDate, setLastPurchasedDate] = useState(getTodayISO());

  // Restock-specific fields
  const [addedQty, setAddedQty] = useState('10');
  const [logExpense, setLogExpense] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (item) {
      setName(item.name);
      setGroup(item.group);
      setSupplier(item.supplier);
      setUnit(item.unit);
      setUnitPrice(String(item.unitPrice));
      setParLevel(String(item.parLevel));
      setCurrentStock(String(item.currentStock));
      setLastPurchasedDate(mode === 'restock' ? getTodayISO() : item.lastPurchasedDate);
      setAddedQty(String(Math.max(1, Math.round(Math.max(10, item.parLevel - item.currentStock)))));
      setLogExpense(true);
    } else {
      setName('');
      setGroup('flour_grains');
      setSupplier('');
      setUnit('kg');
      setUnitPrice('');
      setParLevel('25');
      setCurrentStock('0');
      setLastPurchasedDate(getTodayISO());
    }
  }, [open, item, mode]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === 'restock' && item) {
      const qty = parseFloat(addedQty);
      const price = parseFloat(unitPrice);
      if (!Number.isFinite(qty) || qty <= 0) {
        setError('Enter a restock quantity greater than zero.');
        return;
      }
      if (!Number.isFinite(price) || price <= 0) {
        setError('Enter a valid unit price greater than zero.');
        return;
      }
      setSaving(true);
      try {
        await onRestock(item, {
          addedQty: qty,
          newUnitPrice: price,
          purchaseDate: lastPurchasedDate,
          logExpense,
        });
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not log restock.');
      } finally {
        setSaving(false);
      }
      return;
    }

    const parsedPrice = parseFloat(unitPrice);
    const draft: IngredientDraft = {
      name,
      group,
      supplier,
      unit,
      unitPrice: parsedPrice,
      previousUnitPrice:
        item && parsedPrice !== item.unitPrice
          ? item.unitPrice
          : item
            ? item.previousUnitPrice
            : parsedPrice,
      parLevel: parLevel === '' ? 0 : parseFloat(parLevel),
      currentStock: currentStock === '' ? 0 : parseFloat(currentStock),
      lastPurchasedDate,
    };

    const validated = validateIngredientDraft(draft);
    if (validated.error) {
      setError(validated.error);
      return;
    }

    setSaving(true);
    try {
      await onSave(validated.clean, mode === 'edit' && item ? item.id : null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save ingredient.');
    } finally {
      setSaving(false);
    }
  }

  const restockTotal =
    (parseFloat(addedQty) || 0) * (parseFloat(unitPrice) || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ing-modal-title"
        className="relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto bg-white border border-[#E4DFD5] rounded-xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4DFD5]">
          <h2 id="ing-modal-title" className="font-display text-xl font-semibold text-[#14231F]">
            {mode === 'restock'
              ? `Restock ${item?.name || ''}`
              : mode === 'edit'
                ? 'Edit ingredient'
                : 'Add ingredient'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {mode === 'restock' && item ? (
            <>
              <p className="text-sm text-zinc-600">
                Current stock:{' '}
                <span className="font-mono font-medium text-zinc-900 tabular-nums">
                  {item.currentStock} {item.unit}
                </span>{' '}
                · Par:{' '}
                <span className="font-mono tabular-nums">
                  {item.parLevel} {item.unit}
                </span>
              </p>

              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Quantity bought ({item.unit})
                  </span>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    max={FIELD_LIMITS.QUANTITY_MAX}
                    value={addedQty}
                    onChange={(e) => setAddedQty(e.target.value)}
                    required
                    className="w-full h-10 px-3 font-mono text-sm tabular-nums bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Unit price ({currency}/{item.unit})
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={FIELD_LIMITS.UNIT_COST_MAX}
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    required
                    className="w-full h-10 px-3 font-mono text-sm tabular-nums bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  />
                </label>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Purchase date
                </span>
                <input
                  type="date"
                  value={lastPurchasedDate}
                  onChange={(e) => setLastPurchasedDate(e.target.value)}
                  required
                  className="w-full h-10 px-3 font-mono text-sm bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                />
              </label>

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={logExpense}
                  onChange={(e) => setLogExpense(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                />
                <span className="text-sm text-zinc-700">
                  Also record{' '}
                  <span className="font-mono font-medium text-zinc-900 tabular-nums">
                    {formatCurrency(restockTotal, currency)}
                  </span>{' '}
                  in the Expenses ledger
                </span>
              </label>
            </>
          ) : (
            <>
              <label className="block">
                <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Ingredient name
                </span>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.INGREDIENT_NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Organic Bread Flour"
                  required
                  className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                />
              </label>

              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-zinc-700 mb-1.5">Group</span>
                  <select
                    value={group}
                    onChange={(e) => setGroup(e.target.value as IngredientGroup)}
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  >
                    {INGREDIENT_GROUPS.map((grp) => (
                      <option key={grp} value={grp}>
                        {INGREDIENT_GROUP_LABELS[grp]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-zinc-700 mb-1.5">Unit</span>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.UNIT_MAX}
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="kg, L, bag, tray"
                    required
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  />
                </label>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-zinc-700 mb-1.5">Supplier</span>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.SUPPLIER_MAX}
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder="e.g. Central Milling"
                  className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                />
              </label>

              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Current unit price ({currency})
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={FIELD_LIMITS.UNIT_COST_MAX}
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    placeholder="0.00"
                    required
                    className="w-full h-10 px-3 font-mono text-sm tabular-nums bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Last purchased
                  </span>
                  <input
                    type="date"
                    value={lastPurchasedDate}
                    onChange={(e) => setLastPurchasedDate(e.target.value)}
                    required
                    className="w-full h-10 px-3 font-mono text-sm bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Current stock
                  </span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max={FIELD_LIMITS.QUANTITY_MAX}
                    value={currentStock}
                    onChange={(e) => setCurrentStock(e.target.value)}
                    className="w-full h-10 px-3 font-mono text-sm tabular-nums bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-zinc-700 mb-1.5">Par level</span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max={FIELD_LIMITS.QUANTITY_MAX}
                    value={parLevel}
                    onChange={(e) => setParLevel(e.target.value)}
                    className="w-full h-10 px-3 font-mono text-sm tabular-nums bg-white border border-zinc-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  />
                </label>
              </div>
            </>
          )}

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
              {saving
                ? 'Saving...'
                : mode === 'restock'
                  ? 'Confirm restock'
                  : mode === 'edit'
                    ? 'Save changes'
                    : 'Add ingredient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
