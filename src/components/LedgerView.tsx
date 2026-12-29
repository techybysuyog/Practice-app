import { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type {
  CurrencyCode,
  LedgerTransaction,
  PaymentMethod,
  TransactionCategory,
  TransactionType,
} from '../types/bakery';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  INGREDIENT_GROUP_LABELS,
  PAYMENT_METHOD_LABELS,
  exportTransactionsToCsv,
  formatCurrency,
  formatFullDate,
} from '../lib/format';

interface LedgerViewProps {
  mode: TransactionType;
  currency: CurrencyCode;
  transactions: LedgerTransaction[];
  onAddNew: (type: TransactionType) => void;
  onEdit: (tx: LedgerTransaction) => void;
  onDelete: (tx: LedgerTransaction) => void;
}

export function LedgerView({
  mode,
  currency,
  transactions,
  onAddNew,
  onEdit,
  onDelete,
}: LedgerViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TransactionCategory | 'all'>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | 'all'>('all');

  const categories = mode === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (tx.type !== mode) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (paymentFilter !== 'all' && tx.paymentMethod !== paymentFilter) return false;
      if (q) {
        const hay = `${tx.title} ${tx.vendor} ${tx.notes} ${CATEGORY_LABELS[tx.category]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, mode, categoryFilter, paymentFilter, search]);

  const totalAmount = useMemo(
    () => filtered.reduce((acc, tx) => acc + tx.amount, 0),
    [filtered]
  );

  const avgAmount = filtered.length > 0 ? totalAmount / filtered.length : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#14231F]">
            {mode === 'income' ? 'Income & sales ledger' : 'Expenses & ingredient bills'}
          </h1>
          <p className="text-sm text-[#5A645F] mt-1">
            {mode === 'income'
              ? 'Daily counter totals, wholesale accounts, coffee, and custom orders'
              : 'Raw ingredient invoices, packaging, wages, rent, and utilities'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportTransactionsToCsv(
                filtered,
                `crumb-and-ledger-${mode}.csv`
              )
            }
            disabled={filtered.length === 0}
            className="h-9 px-3.5 inline-flex items-center gap-2 text-xs font-medium text-[#14231F] bg-white border border-[#D4CEC2] rounded-lg hover:bg-[#FAF9F6] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => onAddNew(mode)}
            className="h-9 px-4 inline-flex items-center gap-2 text-xs font-medium text-white bg-[#1A3A32] rounded-lg hover:bg-[#122A24] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {mode === 'income' ? 'Add sale' : 'Add expense'}
          </button>
        </div>
      </div>

      {/* Clean inline summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E4DFD5] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#5A645F]">
            {mode === 'income' ? 'Filtered sales total' : 'Filtered expense total'}
          </p>
          <p
            className={`font-mono text-xl font-semibold tabular-nums mt-1 ${
              mode === 'income' ? 'text-[#0F766E]' : 'text-[#14231F]'
            }`}
          >
            {formatCurrency(totalAmount, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4DFD5] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#5A645F]">Matching entries</p>
          <p className="font-mono text-xl font-semibold text-[#14231F] tabular-nums mt-1">
            {filtered.length}
          </p>
        </div>
        <div className="bg-white border border-[#E4DFD5] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#5A645F]">Average per entry</p>
          <p className="font-mono text-xl font-semibold text-[#14231F] tabular-nums mt-1">
            {formatCurrency(avgAmount, currency)}
          </p>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="bg-white border border-[#E4DFD5] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E4DFD5] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#8D9691] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${mode === 'income' ? 'sales, channels, notes...' : 'ingredients, vendors, notes...'}`}
              className="w-full h-9 pl-9 pr-3 text-sm bg-[#FAF9F6] border border-[#E4DFD5] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32] focus-visible:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as TransactionCategory | 'all')}
              aria-label="Filter by category"
              className="h-9 px-3 text-xs font-medium text-[#14231F] bg-white border border-[#E4DFD5] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32]"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as PaymentMethod | 'all')}
              aria-label="Filter by payment method"
              className="h-9 px-3 text-xs font-medium text-[#14231F] bg-white border border-[#E4DFD5] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32]"
            >
              <option value="all">All payment methods</option>
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                <option key={method} value={method}>
                  {PAYMENT_METHOD_LABELS[method]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#14231F] mb-1">
              No {mode === 'income' ? 'sales' : 'expenses'} match your filters
            </p>
            <p className="text-xs text-[#5A645F] mb-5">
              Adjust your search or record a new {mode === 'income' ? 'sale' : 'expense'} entry.
            </p>
            <button
              type="button"
              onClick={() => onAddNew(mode)}
              className="h-9 px-4 inline-flex items-center gap-2 text-xs font-medium text-white bg-[#1A3A32] rounded-lg hover:bg-[#122A24] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {mode === 'income' ? 'Record sale' : 'Log expense'}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EAE6DC] bg-[#FAF9F6] text-left text-xs font-medium text-[#5A645F]">
                  <th className="py-3 px-5 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Description</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium text-right">Qty / Unit</th>
                  <th className="py-3 px-4 font-medium">Method</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="py-3 px-5 font-mono text-xs text-[#5A645F] tabular-nums whitespace-nowrap">
                      {formatFullDate(tx.date)}
                    </td>
                    <td className="py-3 px-4 min-w-[210px]">
                      <p className="font-medium text-[#14231F] truncate max-w-xs">{tx.title}</p>
                      {(tx.vendor || tx.notes) && (
                        <p className="text-xs text-[#6A736E] truncate max-w-xs">
                          {tx.vendor}
                          {tx.vendor && tx.notes ? ' · ' : ''}
                          {tx.notes}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5A645F] whitespace-nowrap">
                      {CATEGORY_LABELS[tx.category]}
                      {tx.category === 'ingredients' && tx.ingredientGroup !== 'none'
                        ? ` · ${INGREDIENT_GROUP_LABELS[tx.ingredientGroup]}`
                        : ''}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#5A645F] text-right tabular-nums whitespace-nowrap">
                      {tx.quantity > 0 ? `${tx.quantity} ${tx.unit}` : '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5A645F] whitespace-nowrap">
                      {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                    </td>
                    <td
                      className={`py-3 px-4 font-mono text-sm font-medium text-right tabular-nums whitespace-nowrap ${
                        mode === 'income' ? 'text-[#0F766E]' : 'text-[#14231F]'
                      }`}
                    >
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          aria-label={`Edit ${tx.title}`}
                          className="p-1.5 text-[#8D9691] hover:text-[#14231F] rounded-md transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(tx)}
                          aria-label={`Delete ${tx.title}`}
                          className="p-1.5 text-[#8D9691] hover:text-[#B42318] rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
