import { useEffect, useState, type FormEvent } from 'react';
import { Check, Download } from 'lucide-react';
import {
  FIELD_LIMITS,
  type BakerySettings,
  type CurrencyCode,
  type LedgerTransaction,
} from '../types/bakery';
import { CURRENCIES, exportTransactionsToCsv } from '../lib/format';
import { validateBakeryPreferences } from '../lib/validation';

interface SettingsViewProps {
  settings: BakerySettings;
  transactions: LedgerTransaction[];
  onSavePreferences: (
    prefs: Pick<BakerySettings, 'bakeryName' | 'currency' | 'targetFoodCostPct' | 'monthlyFixedOverhead'>
  ) => Promise<void>;
  onLoadSampleData: () => Promise<void>;
  seeding: boolean;
}

export function SettingsView({
  settings,
  transactions,
  onSavePreferences,
  onLoadSampleData,
  seeding,
}: SettingsViewProps) {
  const [bakeryName, setBakeryName] = useState(settings.bakeryName);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);
  const [targetFoodCostPct, setTargetFoodCostPct] = useState(String(settings.targetFoodCostPct));
  const [monthlyFixedOverhead, setMonthlyFixedOverhead] = useState(
    String(settings.monthlyFixedOverhead)
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBakeryName(settings.bakeryName);
    setCurrency(settings.currency);
    setTargetFoodCostPct(String(settings.targetFoodCostPct));
    setMonthlyFixedOverhead(String(settings.monthlyFixedOverhead));
  }, [settings]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    const validated = validateBakeryPreferences({
      bakeryName,
      currency,
      targetFoodCostPct: parseFloat(targetFoodCostPct),
      monthlyFixedOverhead: parseFloat(monthlyFixedOverhead),
    });
    if (validated.error) {
      setError(validated.error);
      return;
    }

    setSaving(true);
    try {
      await onSavePreferences(validated.clean);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save preferences.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#14231F]">
          Bakery settings
        </h1>
        <p className="text-sm text-[#5A645F] mt-1">
          Configure your display currency, ingredient cost benchmark, and ledger exports.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E4DFD5] rounded-xl p-6 space-y-5"
      >
        <label className="block">
          <span className="block text-xs font-medium text-[#14231F] mb-1.5">Bakery name</span>
          <input
            type="text"
            maxLength={FIELD_LIMITS.BAKERY_NAME_MAX}
            value={bakeryName}
            onChange={(e) => setBakeryName(e.target.value)}
            required
            className="w-full h-10 px-3 text-sm bg-white border border-[#D4CEC2] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32]"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-xs font-medium text-[#14231F] mb-1.5">Currency</span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full h-10 px-3 text-sm bg-white border border-[#D4CEC2] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32]"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[#14231F] mb-1.5">
              Target ingredient cost (%)
            </span>
            <input
              type="number"
              step="0.5"
              min={FIELD_LIMITS.TARGET_FOOD_COST_MIN}
              max={FIELD_LIMITS.TARGET_FOOD_COST_MAX}
              value={targetFoodCostPct}
              onChange={(e) => setTargetFoodCostPct(e.target.value)}
              required
              className="w-full h-10 px-3 font-mono text-sm tabular-nums bg-white border border-[#D4CEC2] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32]"
            />
          </label>
        </div>

        <label className="block">
          <span className="block text-xs font-medium text-[#14231F] mb-1.5">
            Monthly fixed overhead target ({currency})
          </span>
          <input
            type="number"
            step="1"
            min="0"
            max={FIELD_LIMITS.OVERHEAD_MAX}
            value={monthlyFixedOverhead}
            onChange={(e) => setMonthlyFixedOverhead(e.target.value)}
            required
            className="w-full h-10 px-3 font-mono text-sm tabular-nums bg-white border border-[#D4CEC2] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32]"
          />
          <span className="block text-xs text-[#6A736E] mt-1">
            Reference target for rent, salaried labor, and recurring utilities.
          </span>
        </label>

        {error && (
          <p className="text-sm text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
              <Check className="w-3.5 h-3.5" />
              Saved
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 text-sm font-medium text-white bg-[#1A3A32] rounded-lg hover:bg-[#122A24] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {saving ? 'Saving...' : 'Save settings'}
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E4DFD5] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">Export ledger</h2>
            <p className="text-xs text-[#5A645F] mt-0.5">
              Download all {transactions.length} income and expense entries as a spreadsheet CSV.
            </p>
          </div>
          <button
            type="button"
            onClick={() => exportTransactionsToCsv(transactions, 'crumb-and-ledger-all.csv')}
            disabled={transactions.length === 0}
            className="h-9 px-4 inline-flex items-center gap-2 text-xs font-medium text-[#14231F] bg-white border border-[#D4CEC2] rounded-lg hover:bg-[#FAF9F6] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </button>
        </div>

        {!settings.demoSeeded && (
          <div className="pt-4 border-t border-[#E4DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-medium text-[#14231F]">Sample bakery entries</h3>
              <p className="text-xs text-[#5A645F] mt-0.5">
                Load 6 example daily sales/expenses and 4 core ingredients in ₹ once to preview charts.
              </p>
            </div>
            <button
              type="button"
              onClick={onLoadSampleData}
              disabled={seeding}
              className="h-9 px-4 text-xs font-medium text-[#1A3A32] bg-[#EAF0ED] hover:bg-[#DCE7E2] rounded-lg disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {seeding ? 'Loading...' : 'Load sample data'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
