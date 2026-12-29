import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  getDocs,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BakerySettings,
  CurrencyCode,
  IngredientDraft,
  IngredientItem,
  LedgerTransaction,
  TransactionDraft,
} from '../types/bakery';
import { buildSampleIngredients, buildSampleTransactions } from './sampleData';

export async function ensureBakerySettings(ownerId: string): Promise<BakerySettings> {
  const path = `bakeries/${ownerId}`;
  const ref = doc(db, 'bakeries', ownerId);
  const inrMigrationKey = `crumb_inr_default_${ownerId}`;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as BakerySettings;
      if (existing.currency === 'USD' && !window.localStorage.getItem(inrMigrationKey)) {
        window.localStorage.setItem(inrMigrationKey, '1');
        await updateDoc(ref, {
          currency: 'INR' as CurrencyCode,
          updatedAt: serverTimestamp(),
        });
        return { ...existing, currency: 'INR' };
      }
      return existing;
    }
    const initial = {
      ownerId,
      bakeryName: 'My Artisan Bakery',
      currency: 'INR' as CurrencyCode,
      targetFoodCostPct: 28,
      monthlyFixedOverhead: 45000,
      demoSeeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    window.localStorage.setItem(inrMigrationKey, '1');
    const createdSnap = await getDoc(ref);
    return createdSnap.data() as BakerySettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateBakeryPreferences(
  ownerId: string,
  prefs: Pick<BakerySettings, 'bakeryName' | 'currency' | 'targetFoodCostPct' | 'monthlyFixedOverhead'>
): Promise<void> {
  const path = `bakeries/${ownerId}`;
  try {
    await updateDoc(doc(db, 'bakeries', ownerId), {
      bakeryName: prefs.bakeryName,
      currency: prefs.currency,
      targetFoodCostPct: prefs.targetFoodCostPct,
      monthlyFixedOverhead: prefs.monthlyFixedOverhead,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchTransactions(ownerId: string): Promise<LedgerTransaction[]> {
  const path = `bakeries/${ownerId}/transactions`;
  try {
    const q = query(
      collection(db, 'bakeries', ownerId, 'transactions'),
      where('ownerId', '==', ownerId),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LedgerTransaction, 'id'>),
      }))
      .sort((a, b) => (a.date === b.date ? b.title.localeCompare(a.title) : b.date.localeCompare(a.date)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchIngredients(ownerId: string): Promise<IngredientItem[]> {
  const path = `bakeries/${ownerId}/ingredients`;
  try {
    const q = query(
      collection(db, 'bakeries', ownerId, 'ingredients'),
      where('ownerId', '==', ownerId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<IngredientItem, 'id'>),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTransaction(
  ownerId: string,
  draft: TransactionDraft
): Promise<string> {
  const path = `bakeries/${ownerId}/transactions`;
  try {
    const docRef = await addDoc(collection(db, 'bakeries', ownerId, 'transactions'), {
      ownerId,
      ...draft,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTransaction(
  ownerId: string,
  txId: string,
  draft: TransactionDraft
): Promise<void> {
  const path = `bakeries/${ownerId}/transactions/${txId}`;
  try {
    await updateDoc(doc(db, 'bakeries', ownerId, 'transactions', txId), {
      ...draft,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(ownerId: string, txId: string): Promise<void> {
  const path = `bakeries/${ownerId}/transactions/${txId}`;
  try {
    await deleteDoc(doc(db, 'bakeries', ownerId, 'transactions', txId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createIngredient(
  ownerId: string,
  draft: IngredientDraft
): Promise<string> {
  const path = `bakeries/${ownerId}/ingredients`;
  try {
    const docRef = await addDoc(collection(db, 'bakeries', ownerId, 'ingredients'), {
      ownerId,
      ...draft,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateIngredient(
  ownerId: string,
  ingredientId: string,
  draft: IngredientDraft
): Promise<void> {
  const path = `bakeries/${ownerId}/ingredients/${ingredientId}`;
  try {
    await updateDoc(doc(db, 'bakeries', ownerId, 'ingredients', ingredientId), {
      ...draft,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function restockIngredient(
  ownerId: string,
  item: IngredientItem,
  params: {
    addedQty: number;
    newUnitPrice: number;
    purchaseDate: string;
    logExpense: boolean;
  }
): Promise<void> {
  const path = `bakeries/${ownerId}/ingredients/${item.id}`;
  try {
    const batch = writeBatch(db);
    const ingRef = doc(db, 'bakeries', ownerId, 'ingredients', item.id);
    const nextStock = Math.min(100_000, Math.round((item.currentStock + params.addedQty) * 100) / 100);
    const previousPrice =
      params.newUnitPrice !== item.unitPrice ? item.unitPrice : item.previousUnitPrice;

    batch.update(ingRef, {
      unitPrice: Math.round(params.newUnitPrice * 100) / 100,
      previousUnitPrice: Math.round(previousPrice * 100) / 100,
      currentStock: nextStock,
      lastPurchasedDate: params.purchaseDate,
      updatedAt: serverTimestamp(),
    });

    if (params.logExpense && params.addedQty > 0) {
      const txRef = doc(collection(db, 'bakeries', ownerId, 'transactions'));
      const total = Math.round(params.addedQty * params.newUnitPrice * 100) / 100;
      batch.set(txRef, {
        ownerId,
        type: 'expense',
        category: 'ingredients',
        date: params.purchaseDate,
        amount: Math.min(1_000_000, total),
        title: `${item.name} restock`.slice(0, 120),
        ingredientGroup: item.group,
        quantity: params.addedQty,
        unit: item.unit,
        unitCost: Math.round(params.newUnitPrice * 100) / 100,
        vendor: item.supplier,
        paymentMethod: 'card',
        notes: 'Logged from ingredient restock.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteIngredient(ownerId: string, ingredientId: string): Promise<void> {
  const path = `bakeries/${ownerId}/ingredients/${ingredientId}`;
  try {
    await deleteDoc(doc(db, 'bakeries', ownerId, 'ingredients', ingredientId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleBakeryData(ownerId: string): Promise<void> {
  const path = `bakeries/${ownerId}`;
  try {
    const batch = writeBatch(db);
    const bakeryRef = doc(db, 'bakeries', ownerId);
    batch.update(bakeryRef, {
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });

    for (const tx of buildSampleTransactions()) {
      const ref = doc(collection(db, 'bakeries', ownerId, 'transactions'));
      batch.set(ref, {
        ownerId,
        ...tx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const ing of buildSampleIngredients()) {
      const ref = doc(collection(db, 'bakeries', ownerId, 'ingredients'));
      batch.set(ref, {
        ownerId,
        ...ing,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
