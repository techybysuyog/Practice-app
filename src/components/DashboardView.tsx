import { useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ArrowRight, Pencil, Plus, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import type {
  AppView,
  BakerySettings,
  DateRangeKey,
  IngredientItem,
  LedgerTransaction,
  TransactionType,
} from '../types/bakery';
import {
  buildCategoryBreakdown,
  buildDailySeries,
  buildIngredientGroupBreakdown,
  computePeriodSummary,
  filterTransactionsByRange,
} from '../lib/analytics';
import {
  CATEGORY_LABELS,
  INGREDIENT_GROUP_LABELS,
  formatCompactCurrency,
  formatCurrency,
  formatShortDate,
} from '../lib/format';

interface DashboardViewProps {
  settings: BakerySettings;
  transactions: LedgerTransaction[];
  ingredients: IngredientItem[];
  range: DateRangeKey;
  onChangeRange: (range: DateRangeKey) => void;
  onOpenNewEntry: (type: TransactionType) => void;
  onEditEntry: (tx: LedgerTransaction) => void;
  onDeleteEntry: (tx: LedgerTransaction) => void;
  onNavigate: (view: AppView) => void;
  onLoadSampleData: () => Promise<void>;
  seeding: boolean;
}

const RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: '7d', label: '7 Days' },
  { key: '14d', label: '14 Days' },
  { key: '30d', label: '30 Days' },
  { key: '90d', label: '90 Days' },
];

export function DashboardView({
  settings,
  transactions,
  ingredients,
  range,
  onChangeRange,
  onOpenNewEntry,
  onEditEntry,
  onDeleteEntry,
  onNavigate,
  onLoadSampleData,
  seeding,
}: DashboardViewProps) {
  const { currency, targetFoodCostPct } = settings;

  const rangedTransactions = useMemo(
    () => filterTransactionsByRange(transactions, range),
    [transactions, range]
  );

  const summary = useMemo(
    () => computePeriodSummary(rangedTransactions, ingredients, range),
    [rangedTransactions, ingredients, range]
  );

  const dailySeries = useMemo(
    () => buildDailySeries(rangedTransactions, range),
    [rangedTransactions, range]
  );

  const incomeBreakdown = useMemo(
    () => buildCategoryBreakdown(rangedTransactions, 'income'),
    [rangedTransactions]
  );

  const ingredientBreakdown = useMemo(
    () => buildIngredientGroupBreakdown(rangedTransactions),
    [rangedTransactions]
  );

  const recentEntries = useMemo(
    () => rangedTransactions.slice(0, 6),
    [rangedTransactions]
  );

  const isEmpty = transactions.length === 0;
  const foodCostDelta = summary.foodCostPct - targetFoodCostPct;
  const foodCostOverTarget = summary.totalIncome > 0 && foodCostDelta > 0;

  if (isEmpty) {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-[#E4DFD5] rounded-xl p-8 sm:p-12 text-center">
          <div className="max-w-md mx-auto">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#14231F] text-balance mb-3">
              Your bakery ledger is ready
            </h1>
            <p className="text-[15px] text-[#5A645F] leading-relaxed mb-7">
              Record your first day of counter sales or ingredient invoices in ₹ to unlock live charts, food cost percentages, and profit margins.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenNewEntry('income')}
                className="h-10 px-5 inline-flex items-center gap-2 text-sm font-medium text-white bg-[#1A3A32] rounded-lg hover:bg-[#122A24] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Log first sale
              </button>
              {!settings.demoSeeded && (
                <button
                  type="button"
                  onClick={onLoadSampleData}
                  disabled={seeding}
                  className="h-10 px-5 inline-flex items-center gap-2 text-sm font-medium text-[#14231F] bg-white border border-[#D4CEC2] rounded-lg hover:bg-[#F9F8F5] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {seeding ? 'Loading sample...' : 'Load sample bakery data'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page title row + date range segmented control */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#14231F]">
            Daily sales &amp; cost overview
          </h1>
          <p className="text-sm text-[#5A645F] mt-1">
            {settings.bakeryName}
            <span aria-hidden="true"> · </span>
            {summary.incomeCount} sales
            <span aria-hidden="true"> · </span>
            {summary.expenseCount} expense entries
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-[#EAE6DC] rounded-lg self-start sm:self-auto"
          role="group"
          aria-label="Date range"
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => onChangeRange(opt.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                range === opt.key
                  ? 'bg-[#1A3A32] text-white shadow-xs'
                  : 'text-[#4A5550] hover:text-[#14231F]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4-Column Flat KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4DFD5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5A645F]">Total sales</p>
          <p className="font-mono text-2xl font-semibold text-[#0F766E] tabular-nums mt-2">
            {formatCurrency(summary.totalIncome, currency)}
          </p>
          <p className="text-xs text-[#6A736E] mt-2 tabular-nums">
            Avg {formatCurrency(summary.avgDailySales, currency)} / active day
          </p>
        </div>

        <div className="bg-white border border-[#E4DFD5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5A645F]">Ingredient costs</p>
          <p className="font-mono text-2xl font-semibold text-[#C27803] tabular-nums mt-2">
            {formatCurrency(summary.ingredientCost, currency)}
          </p>
          <p
            className={`text-xs mt-2 tabular-nums flex items-center gap-1 ${
              foodCostOverTarget ? 'text-[#B42318]' : 'text-[#0F766E]'
            }`}
          >
            {summary.totalIncome > 0 ? (
              <>
                {foodCostOverTarget ? (
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {summary.foodCostPct.toFixed(1)}% of sales ({foodCostOverTarget ? 'above' : 'within'}{' '}
                  {targetFoodCostPct}% target)
                </span>
              </>
            ) : (
              <span className="text-[#6A736E]">Target {targetFoodCostPct}% of sales</span>
            )}
          </p>
        </div>

        <div className="bg-white border border-[#E4DFD5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5A645F]">Total expenses</p>
          <p className="font-mono text-2xl font-semibold text-[#14231F] tabular-nums mt-2">
            {formatCurrency(summary.totalExpenses, currency)}
          </p>
          <p className="text-xs text-[#6A736E] mt-2 tabular-nums">
            {formatCurrency(summary.otherExpenses, currency)} non-ingredient overhead
          </p>
        </div>

        <div className="bg-white border border-[#E4DFD5] rounded-xl p-5">
          <p className="text-xs font-medium text-[#5A645F]">Net profit</p>
          <p
            className={`font-mono text-2xl font-semibold tabular-nums mt-2 ${
              summary.netProfit >= 0 ? 'text-[#1A3A32]' : 'text-[#B42318]'
            }`}
          >
            {formatCurrency(summary.netProfit, currency)}
          </p>
          <p className="text-xs text-[#6A736E] mt-2 tabular-nums">
            {summary.totalIncome > 0
              ? `${summary.profitMarginPct.toFixed(1)}% net margin`
              : 'Add sales to compute margin'}
            {summary.lowStockCount > 0 && ` · ${summary.lowStockCount} low stock`}
          </p>
        </div>
      </div>

      {/* Primary Chart: Daily Sales vs Expenses & Ingredient Cost */}
      <section className="bg-white border border-[#E4DFD5] rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Daily sales vs. costs
            </h2>
            <p className="text-xs text-[#5A645F] mt-0.5">
              Revenue compared against total expenses and raw ingredient spend
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#4A5550]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E]" aria-hidden="true" />
              Sales
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#A8A29E]" aria-hidden="true" />
              Expenses
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#D97706]" aria-hidden="true" />
              Ingredients
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailySeries} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAE6DC" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                minTickGap={16}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={62}
                tickFormatter={(val: number) => formatCompactCurrency(val, currency)}
              />
              <Tooltip
                cursor={{ fill: 'rgba(20, 35, 31, 0.04)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0].payload as {
                    income: number;
                    expenses: number;
                    ingredients: number;
                    net: number;
                  };
                  return (
                    <div className="bg-white border border-[#E4DFD5] rounded-lg px-3.5 py-2.5 shadow-sm text-xs">
                      <p className="font-medium text-[#14231F] mb-1.5">{label}</p>
                      <div className="space-y-1 font-mono tabular-nums">
                        <div className="flex items-center justify-between gap-5">
                          <span className="text-[#5A645F] font-sans">Sales</span>
                          <span className="text-[#0F766E] font-medium">
                            {formatCurrency(row.income, currency)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-5">
                          <span className="text-[#5A645F] font-sans">Expenses</span>
                          <span className="text-[#14231F]">
                            {formatCurrency(row.expenses, currency)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-5">
                          <span className="text-[#5A645F] font-sans">Ingredients</span>
                          <span className="text-[#C27803]">
                            {formatCurrency(row.ingredients, currency)}
                          </span>
                        </div>
                        <div className="pt-1 mt-1 border-t border-[#EAE6DC] flex items-center justify-between gap-5">
                          <span className="text-[#14231F] font-sans font-medium">Net</span>
                          <span
                            className={`font-semibold ${
                              row.net >= 0 ? 'text-[#0F766E]' : 'text-[#B42318]'
                            }`}
                          >
                            {formatCurrency(row.net, currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="income" name="Sales" fill="#0F766E" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="expenses" name="Expenses" fill="#A8A29E" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Line
                type="monotone"
                dataKey="ingredients"
                name="Ingredients"
                stroke="#D97706"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#D97706', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Split Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Income by channel */}
        <section className="bg-white border border-[#E4DFD5] rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14231F]">
                Revenue by channel
              </h2>
              <p className="text-xs text-[#5A645F] mt-0.5">Where your bakery sales originate</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('income')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#1A3A32] cursor-pointer whitespace-nowrap shrink-0"
            >
              View sales
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {incomeBreakdown.length === 0 ? (
            <p className="text-sm text-[#5A645F] my-auto py-8 text-center">
              No sales recorded in this period.
            </p>
          ) : (
            <div className="space-y-4">
              {incomeBreakdown.map((item) => (
                <div key={item.category}>
                  <div className="flex items-baseline justify-between gap-2 text-sm mb-1.5">
                    <span className="font-medium text-[#14231F] truncate">{item.label}</span>
                    <span className="font-mono text-xs text-[#5A645F] tabular-nums shrink-0">
                      <span className="font-medium text-[#14231F]">
                        {formatCurrency(item.amount, currency)}
                      </span>{' '}
                      · {item.sharePct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#EFECE5] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(2, item.sharePct)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Ingredient cost breakdown */}
        <section className="bg-white border border-[#E4DFD5] rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14231F]">
                Ingredient cost mix
              </h2>
              <p className="text-xs text-[#5A645F] mt-0.5">
                Spend by raw pantry group
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ingredients')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C27803] hover:text-[#92400E] cursor-pointer whitespace-nowrap shrink-0"
            >
              Cost catalog
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {ingredientBreakdown.length === 0 ? (
            <p className="text-sm text-[#5A645F] my-auto py-8 text-center">
              No ingredient purchases recorded in this period.
            </p>
          ) : (
            <div className="space-y-4">
              {ingredientBreakdown.map((item) => (
                <div key={item.group}>
                  <div className="flex items-baseline justify-between gap-2 text-sm mb-1.5">
                    <span className="font-medium text-[#14231F] truncate">{item.label}</span>
                    <span className="font-mono text-xs text-[#5A645F] tabular-nums shrink-0">
                      <span className="font-medium text-[#14231F]">
                        {formatCurrency(item.amount, currency)}
                      </span>{' '}
                      · {item.sharePct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#EFECE5] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(2, item.sharePct)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Food cost target meter */}
          <div className="mt-6 pt-4 border-t border-[#E4DFD5]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[#5A645F]">Food cost vs. {targetFoodCostPct}% target</span>
              <span
                className={`font-mono font-medium tabular-nums ${
                  foodCostOverTarget ? 'text-[#B42318]' : 'text-[#0F766E]'
                }`}
              >
                {summary.foodCostPct.toFixed(1)}%
              </span>
            </div>
            <div className="relative h-2 w-full bg-[#EFECE5] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  foodCostOverTarget ? 'bg-[#B42318]' : 'bg-[#C27803]'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, summary.foodCostPct))}%` }}
              />
              <div
                className="absolute inset-y-0 w-0.5 bg-[#14231F]"
                style={{ left: `${Math.min(100, Math.max(0, targetFoodCostPct))}%` }}
                aria-hidden="true"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Recent ledger activity */}
      <section className="bg-white border border-[#E4DFD5] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#E4DFD5] flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[#14231F]">Recent activity</h2>
          <div className="flex items-center gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={() => onNavigate('income')}
              className="text-[#0F766E] hover:text-[#1A3A32] cursor-pointer whitespace-nowrap shrink-0"
            >
              All sales
            </button>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="text-[#5A645F] hover:text-[#14231F] cursor-pointer whitespace-nowrap shrink-0"
            >
              All expenses
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#EAE6DC] bg-[#FAF9F6] text-left text-xs font-medium text-[#5A645F]">
                <th className="py-3 px-5 sm:px-6 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Entry</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-5 sm:px-6 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4]">
              {recentEntries.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#FAF9F6] transition-colors">
                  <td className="py-3 px-5 sm:px-6 font-mono text-xs text-[#5A645F] tabular-nums whitespace-nowrap">
                    {formatShortDate(tx.date)}
                  </td>
                  <td className="py-3 px-4 min-w-[200px]">
                    <p className="font-medium text-[#14231F] truncate max-w-xs">{tx.title}</p>
                    <p className="text-xs text-[#6A736E] truncate max-w-xs">
                      {tx.vendor || (tx.type === 'income' ? 'Direct sale' : 'Vendor')}
                      {tx.quantity > 0 && tx.unit ? ` · ${tx.quantity} ${tx.unit}` : ''}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#5A645F] whitespace-nowrap">
                    {CATEGORY_LABELS[tx.category]}
                    {tx.category === 'ingredients' && tx.ingredientGroup !== 'none'
                      ? ` · ${INGREDIENT_GROUP_LABELS[tx.ingredientGroup]}`
                      : ''}
                  </td>
                  <td
                    className={`py-3 px-4 font-mono text-sm font-medium text-right tabular-nums whitespace-nowrap ${
                      tx.type === 'income' ? 'text-[#0F766E]' : 'text-[#14231F]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '−'}
                    {formatCurrency(tx.amount, currency)}
                  </td>
                  <td className="py-3 px-5 sm:px-6 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditEntry(tx)}
                        aria-label={`Edit ${tx.title}`}
                        className="p-1.5 text-[#8D9691] hover:text-[#14231F] rounded-md transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(tx)}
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
      </section>
    </div>
  );
}
