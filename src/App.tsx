import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Menu, Plus } from 'lucide-react';
import { auth } from './firebase';
import type {
  AppView,
  BakerySettings,
  DateRangeKey,
  IngredientDraft,
  IngredientItem,
  LedgerTransaction,
  TransactionDraft,
  TransactionType,
} from './types/bakery';
import {
  createIngredient,
  createTransaction,
  deleteIngredient,
  deleteTransaction,
  ensureBakerySettings,
  fetchIngredients,
  fetchTransactions,
  restockIngredient,
  seedSampleBakeryData,
  updateBakeryPreferences,
  updateIngredient,
  updateTransaction,
} from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { LedgerView } from './components/LedgerView';
import { IngredientsView } from './components/IngredientsView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import { IngredientModal } from './components/IngredientModal';

const VIEW_LABELS: Record<AppView, string> = {
  dashboard: 'Overview',
  income: 'Income & Sales',
  expenses: 'Expenses',
  ingredients: 'Ingredient Costs',
  settings: 'Settings',
};

function BakeryWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [settings, setSettings] = useState<BakerySettings | null>(null);
  const [transactions, setTransactions] = useState<LedgerTransaction[]>([]);
  const [ingredients, setIngredients] = useState<IngredientItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [range, setRange] = useState<DateRangeKey>('7d');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Transaction modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalDefaultType, setTxModalDefaultType] = useState<TransactionType>('income');
  const [editingTx, setEditingTx] = useState<LedgerTransaction | null>(null);

  // Ingredient modal state
  const [ingModalOpen, setIngModalOpen] = useState(false);
  const [ingModalMode, setIngModalMode] = useState<'create' | 'edit' | 'restock'>('create');
  const [selectedIngredient, setSelectedIngredient] = useState<IngredientItem | null>(null);

  // In-app delete confirmation modal
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: 'transaction'; item: LedgerTransaction }
    | { kind: 'ingredient'; item: IngredientItem }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const refreshData = useCallback(async (uid: string) => {
    setLoadingData(true);
    setLoadError(null);
    try {
      const [loadedSettings, loadedTx, loadedIng] = await Promise.all([
        ensureBakerySettings(uid),
        fetchTransactions(uid),
        fetchIngredients(uid),
      ]);
      setSettings(loadedSettings);
      setTransactions(loadedTx);
      setIngredients(loadedIng);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load bakery data.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setSettings(null);
      setTransactions([]);
      setIngredients([]);
      return;
    }
    void refreshData(user.uid);
  }, [authReady, user, refreshData]);

  async function handleSaveTransaction(draft: TransactionDraft, editingId: string | null) {
    if (!user) return;
    if (editingId) {
      await updateTransaction(user.uid, editingId, draft);
      showToast('Entry updated');
    } else {
      await createTransaction(user.uid, draft);
      showToast(draft.type === 'income' ? 'Sale recorded' : 'Expense recorded');
    }
    const updatedTx = await fetchTransactions(user.uid);
    setTransactions(updatedTx);
  }

  async function handleSaveIngredient(draft: IngredientDraft, editingId: string | null) {
    if (!user) return;
    if (editingId) {
      await updateIngredient(user.uid, editingId, draft);
      showToast('Ingredient updated');
    } else {
      await createIngredient(user.uid, draft);
      showToast('Ingredient added');
    }
    const updatedIng = await fetchIngredients(user.uid);
    setIngredients(updatedIng);
  }

  async function handleRestockIngredient(
    item: IngredientItem,
    params: {
      addedQty: number;
      newUnitPrice: number;
      purchaseDate: string;
      logExpense: boolean;
    }
  ) {
    if (!user) return;
    await restockIngredient(user.uid, item, params);
    const [updatedIng, updatedTx] = await Promise.all([
      fetchIngredients(user.uid),
      params.logExpense ? fetchTransactions(user.uid) : Promise.resolve(transactions),
    ]);
    setIngredients(updatedIng);
    if (params.logExpense) setTransactions(updatedTx);
    showToast(params.logExpense ? 'Restock saved and logged to expenses' : 'Stock updated');
  }

  async function handleConfirmDelete() {
    if (!user || !pendingDelete) return;
    setDeleting(true);
    try {
      if (pendingDelete.kind === 'transaction') {
        await deleteTransaction(user.uid, pendingDelete.item.id);
        setTransactions((prev) => prev.filter((t) => t.id !== pendingDelete.item.id));
        showToast('Entry deleted');
      } else {
        await deleteIngredient(user.uid, pendingDelete.item.id);
        setIngredients((prev) => prev.filter((i) => i.id !== pendingDelete.item.id));
        showToast('Ingredient removed');
      }
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  async function handleSavePreferences(
    prefs: Pick<BakerySettings, 'bakeryName' | 'currency' | 'targetFoodCostPct' | 'monthlyFixedOverhead'>
  ) {
    if (!user) return;
    await updateBakeryPreferences(user.uid, prefs);
    setSettings((prev) => (prev ? { ...prev, ...prefs } : prev));
    showToast('Settings saved');
  }

  async function handleLoadSampleData() {
    if (!user || seeding) return;
    setSeeding(true);
    try {
      await seedSampleBakeryData(user.uid);
      await refreshData(user.uid);
      showToast('Sample bakery entries added');
    } finally {
      setSeeding(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
  }

  function openNewEntryModal(type: TransactionType) {
    setEditingTx(null);
    setTxModalDefaultType(type);
    setTxModalOpen(true);
  }

  function openEditEntryModal(tx: LedgerTransaction) {
    setEditingTx(tx);
    setTxModalDefaultType(tx.type);
    setTxModalOpen(true);
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F2EE] flex items-center justify-center p-6">
        <p className="font-display text-lg text-[#5A645F]">Loading Crumb &amp; Ledger...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const lowStockCount = ingredients.filter((i) => i.currentStock < i.parLevel).length;
  const activeSettings: BakerySettings = settings ?? {
    ownerId: user.uid,
    bakeryName: 'My Artisan Bakery',
    currency: 'INR',
    targetFoodCostPct: 28,
    monthlyFixedOverhead: 45000,
    demoSeeded: false,
    createdAt: null,
    updatedAt: null,
  };

  return (
    <div className="min-h-screen bg-[#F4F2EE]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        bakeryName={activeSettings.bakeryName}
        userEmail={user.email}
        lowStockCount={lowStockCount}
        onSignOut={() => void handleSignOut()}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-60 min-h-screen flex flex-col">
        {/* Clean top bar contract: breadcrumb left, 1 primary action right */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-xs border-b border-[#E4DFD5] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#5A645F] hover:text-[#14231F] rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#6A736E] hidden sm:inline truncate">
                {activeSettings.bakeryName}
              </span>
              <span className="text-[#CBC4B6] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-[#14231F] whitespace-nowrap shrink-0">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              openNewEntryModal(activeView === 'expenses' ? 'expense' : 'income')
            }
            className="h-9 px-4 inline-flex items-center gap-2 text-xs font-medium text-white bg-[#1A3A32] rounded-lg hover:bg-[#122A24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A3A32] focus-visible:ring-offset-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add entry
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {loadError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-4">
              <p className="text-sm text-red-800">
                Could not load your latest bakery records. Please retry.
              </p>
              <button
                type="button"
                onClick={() => void refreshData(user.uid)}
                className="h-8 px-3 text-xs font-medium text-red-900 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {loadingData && !settings ? (
            <div className="space-y-6">
              <div className="h-9 w-64 bg-zinc-200/70 rounded-lg animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 bg-white border border-zinc-200 rounded-xl animate-pulse"
                  />
                ))}
              </div>
              <div className="h-80 bg-white border border-zinc-200 rounded-xl animate-pulse" />
            </div>
          ) : activeView === 'dashboard' ? (
            <DashboardView
              settings={activeSettings}
              transactions={transactions}
              ingredients={ingredients}
              range={range}
              onChangeRange={setRange}
              onOpenNewEntry={openNewEntryModal}
              onEditEntry={openEditEntryModal}
              onDeleteEntry={(tx) => setPendingDelete({ kind: 'transaction', item: tx })}
              onNavigate={setActiveView}
              onLoadSampleData={handleLoadSampleData}
              seeding={seeding}
            />
          ) : activeView === 'income' ? (
            <LedgerView
              mode="income"
              currency={activeSettings.currency}
              transactions={transactions}
              onAddNew={openNewEntryModal}
              onEdit={openEditEntryModal}
              onDelete={(tx) => setPendingDelete({ kind: 'transaction', item: tx })}
            />
          ) : activeView === 'expenses' ? (
            <LedgerView
              mode="expense"
              currency={activeSettings.currency}
              transactions={transactions}
              onAddNew={openNewEntryModal}
              onEdit={openEditEntryModal}
              onDelete={(tx) => setPendingDelete({ kind: 'transaction', item: tx })}
            />
          ) : activeView === 'ingredients' ? (
            <IngredientsView
              currency={activeSettings.currency}
              ingredients={ingredients}
              onAdd={() => {
                setSelectedIngredient(null);
                setIngModalMode('create');
                setIngModalOpen(true);
              }}
              onEdit={(item) => {
                setSelectedIngredient(item);
                setIngModalMode('edit');
                setIngModalOpen(true);
              }}
              onRestock={(item) => {
                setSelectedIngredient(item);
                setIngModalMode('restock');
                setIngModalOpen(true);
              }}
              onDelete={(item) => setPendingDelete({ kind: 'ingredient', item })}
            />
          ) : (
            <SettingsView
              settings={activeSettings}
              transactions={transactions}
              onSavePreferences={handleSavePreferences}
              onLoadSampleData={handleLoadSampleData}
              seeding={seeding}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        currency={activeSettings.currency}
        defaultType={txModalDefaultType}
        editing={editingTx}
        onSave={handleSaveTransaction}
      />

      {/* Add / Edit / Restock Ingredient Modal */}
      <IngredientModal
        open={ingModalOpen}
        onClose={() => setIngModalOpen(false)}
        currency={activeSettings.currency}
        mode={ingModalMode}
        item={selectedIngredient}
        onSave={handleSaveIngredient}
        onRestock={handleRestockIngredient}
      />

      {/* In-app delete confirmation modal */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => !deleting && setPendingDelete(null)}
            aria-hidden="true"
          />
          <div
            role="alertdialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-sm bg-white border border-zinc-200 rounded-xl p-6"
          >
            <h2 className="font-display text-lg font-semibold text-zinc-900 mb-2">
              {pendingDelete.kind === 'transaction' ? 'Delete entry?' : 'Remove ingredient?'}
            </h2>
            <p className="text-sm text-zinc-600 mb-5">
              “
              {pendingDelete.kind === 'transaction'
                ? pendingDelete.item.title
                : pendingDelete.item.name}
              ” will be permanently removed from your bakery records.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
                className="h-9 px-4 text-xs font-medium text-zinc-700 hover:bg-zinc-100 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="h-9 px-4 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle toast feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#14231F] text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-md border border-white/10"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BakeryWorkspace />
    </ErrorBoundary>
  );
}
