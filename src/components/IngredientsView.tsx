import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Wheat,
} from 'lucide-react';
import type { CurrencyCode, IngredientGroup, IngredientItem } from '../types/bakery';
import {
  INGREDIENT_GROUPS,
  INGREDIENT_GROUP_LABELS,
  formatCurrency,
  formatShortDate,
} from '../lib/format';

interface IngredientsViewProps {
  currency: CurrencyCode;
  ingredients: IngredientItem[];
  onAdd: () => void;
  onEdit: (item: IngredientItem) => void;
  onRestock: (item: IngredientItem) => void;
  onDelete: (item: IngredientItem) => void;
}

export function IngredientsView({
  currency,
  ingredients,
  onAdd,
  onEdit,
  onRestock,
  onDelete,
}: IngredientsViewProps) {
  const [groupFilter, setGroupFilter] = useState<IngredientGroup | 'all'>('all');
  const [lowOnly, setLowOnly] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const filtered = useMemo(() => {
    return ingredients.filter((item) => {
      if (groupFilter !== 'all' && item.group !== groupFilter) return false;
      if (lowOnly && item.currentStock >= item.parLevel) return false;
      return true;
    });
  }, [ingredients, groupFilter, lowOnly]);

  const lowStockCount = useMemo(
    () => ingredients.filter((i) => i.currentStock < i.parLevel).length,
    [ingredients]
  );

  const totalInventoryValue = useMemo(
    () => ingredients.reduce((sum, i) => sum + i.currentStock * i.unitPrice, 0),
    [ingredients]
  );

  return (
    <div className="space-y-6">
      {/* Editorial header banner with generated ingredient flatlay */}
      <div className="bg-white border border-[#E4DFD5] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#14231F]">
              Ingredient cost catalog
            </h1>
            <p className="text-sm text-[#5A645F] mt-1.5 max-w-xl">
              Monitor supplier unit prices, spot price drift between deliveries, and log restocks directly into your expense ledger.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 pt-2 text-sm">
            <div>
              <p className="text-xs text-[#5A645F]">Tracked items</p>
              <p className="font-mono font-semibold text-[#14231F] tabular-nums mt-0.5">
                {ingredients.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A645F]">Stock value on hand</p>
              <p className="font-mono font-semibold text-[#0F766E] tabular-nums mt-0.5">
                {formatCurrency(totalInventoryValue, currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A645F]">Below par level</p>
              <p
                className={`font-mono font-semibold tabular-nums mt-0.5 ${
                  lowStockCount > 0 ? 'text-[#C27803]' : 'text-[#0F766E]'
                }`}
              >
                {lowStockCount}
              </p>
            </div>
          </div>
        </div>

        <div className="md:col-span-4 relative min-h-[160px] bg-[#EAE6DC]">
          {!imgFailed ? (
            <img
              src="/src/assets/images/bakery_ingredients_flatlay_1798525200676.jpg"
              alt="Overhead view of bread flour, cultured butter, sourdough starter, eggs, and brass scale"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center bg-[#EAE6DC]">
              <Wheat className="w-10 h-10 text-[#6A736E]" />
            </div>
          )}
        </div>
      </div>

      {/* Filter bar + add button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE6DC] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setGroupFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              groupFilter === 'all'
                ? 'bg-[#1A3A32] text-white shadow-xs'
                : 'text-[#4A5550] hover:text-[#14231F]'
            }`}
          >
            All groups
          </button>
          {INGREDIENT_GROUPS.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(grp)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                groupFilter === grp
                  ? 'bg-[#1A3A32] text-white shadow-xs'
                  : 'text-[#4A5550] hover:text-[#14231F]'
              }`}
            >
              {INGREDIENT_GROUP_LABELS[grp]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setLowOnly((prev) => !prev)}
            className={`h-9 px-3.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              lowOnly
                ? 'bg-[#FEF6E7] border-[#E7B55B] text-[#8F5304]'
                : 'bg-white border-[#E4DFD5] text-[#14231F] hover:bg-[#FAF9F6]'
            }`}
          >
            {lowOnly ? 'Showing low stock' : 'Low stock only'}
          </button>
          <button
            type="button"
            onClick={onAdd}
            className="h-9 px-4 inline-flex items-center gap-2 text-xs font-medium text-white bg-[#1A3A32] rounded-lg hover:bg-[#122A24] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add ingredient
          </button>
        </div>
      </div>

      {/* Ingredients Table */}
      <div className="bg-white border border-[#E4DFD5] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#14231F] mb-1">No ingredients listed</p>
            <p className="text-xs text-[#5A645F] mb-5">
              Track flour, butter, chocolate, and produce to stay ahead of supplier price changes.
            </p>
            <button
              type="button"
              onClick={onAdd}
              className="h-9 px-4 inline-flex items-center gap-2 text-xs font-medium text-white bg-[#1A3A32] rounded-lg hover:bg-[#122A24] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add first ingredient
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EAE6DC] bg-[#FAF9F6] text-left text-xs font-medium text-[#5A645F]">
                  <th className="py-3 px-5 font-medium">Ingredient</th>
                  <th className="py-3 px-4 font-medium">Group</th>
                  <th className="py-3 px-4 font-medium">Stock / Par</th>
                  <th className="py-3 px-4 font-medium text-right">Unit price</th>
                  <th className="py-3 px-4 font-medium text-right">Price change</th>
                  <th className="py-3 px-4 font-medium">Last bought</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {filtered.map((item) => {
                  const isLow = item.currentStock < item.parLevel;
                  const pctFill =
                    item.parLevel > 0 ? Math.min(100, (item.currentStock / item.parLevel) * 100) : 100;
                  const prev = item.previousUnitPrice > 0 ? item.previousUnitPrice : item.unitPrice;
                  const diffPct = prev > 0 ? ((item.unitPrice - prev) / prev) * 100 : 0;

                  return (
                    <tr key={item.id} className="hover:bg-[#FAF9F6] transition-colors">
                      <td className="py-3.5 px-5 min-w-[200px]">
                        <p className="font-medium text-[#14231F]">{item.name}</p>
                        <p className="text-xs text-[#6A736E]">
                          {item.supplier || 'No supplier set'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5A645F] whitespace-nowrap">
                        {INGREDIENT_GROUP_LABELS[item.group]}
                      </td>
                      <td className="py-3.5 px-4 min-w-[160px]">
                        <div className="flex items-center justify-between gap-2 text-xs mb-1">
                          <span className="font-mono text-[#14231F] tabular-nums">
                            {item.currentStock} / {item.parLevel} {item.unit}
                          </span>
                          {isLow && (
                            <span className="inline-flex items-center gap-1 text-[#C27803] font-medium">
                              <AlertTriangle className="w-3 h-3" />
                              Low
                            </span>
                          )}
                        </div>
                        <div className="h-1.5 w-full bg-[#EFECE5] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isLow ? 'bg-[#D97706]' : 'bg-[#0F766E]'
                            }`}
                            style={{ width: `${Math.max(4, pctFill)}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-sm font-medium text-[#14231F] text-right tabular-nums whitespace-nowrap">
                        {formatCurrency(item.unitPrice, currency)}
                        <span className="text-xs text-[#6A736E] font-normal">/{item.unit}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {Math.abs(diffPct) < 0.05 ? (
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-[#6A736E] tabular-nums">
                            <Minus className="w-3 h-3" />
                            Flat
                          </span>
                        ) : diffPct > 0 ? (
                          <span className="inline-flex items-center gap-0.5 font-mono text-xs text-[#B42318] tabular-nums">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            +{diffPct.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 font-mono text-xs text-[#0F766E] tabular-nums">
                            <ArrowDownRight className="w-3.5 h-3.5" />
                            {diffPct.toFixed(1)}%
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#5A645F] tabular-nums whitespace-nowrap">
                        {formatShortDate(item.lastPurchasedDate)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onRestock(item)}
                            className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#1A3A32] bg-[#EAF0ED] hover:bg-[#DCE7E2] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Restock
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            aria-label={`Edit ${item.name}`}
                            className="p-1.5 text-[#8D9691] hover:text-[#14231F] rounded-md transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(item)}
                            aria-label={`Delete ${item.name}`}
                            className="p-1.5 text-[#8D9691] hover:text-[#B42318] rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
