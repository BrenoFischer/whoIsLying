import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PACKS, FREE_PACK_IDS, PAID_SKUS, type Pack } from '@/data/packs';

const PURCHASED_PACKS_KEY = '@purchased_packs';
// When the store first left out a pack we have cached: { [packId]: timestamp }.
const MISSING_SINCE_KEY = '@packs_missing_since';
// Two launches this far apart must both miss a pack before it is relocked.
const RELOCK_DELAY_MS = 60 * 60 * 1000;

// expo-iap requires a native build (dev client or production).
// It will NOT work in Expo Go. This check lets the app run gracefully
// in Expo Go with all free packs accessible and paid packs locked.
//
// Note: in Expo SDK 54+, `NativeModulesProxy` was removed in favour of
// `requireOptionalNativeModule`. We try the modern API first and fall
// back to the legacy one so the gate keeps working on older Expo SDKs.
const IAP_AVAILABLE = (() => {
  try {
    const core = require('expo-modules-core');
    if (typeof core.requireOptionalNativeModule === 'function') {
      return core.requireOptionalNativeModule('ExpoIap') != null;
    }
    return core.NativeModulesProxy?.ExpoIap != null;
  } catch {
    return false;
  }
})();

type StoreProduct = { displayPrice: string };

// The fields we read from expo-iap's Purchase. The library's own type is a
// platform union, and `isAcknowledgedAndroid` only exists on one side of it.
type StorePurchase = {
  productId: string;
  purchaseState: 'pending' | 'purchased' | 'unknown';
  purchaseToken?: string | null;
  isAcknowledgedAndroid?: boolean | null;
};

// What the store told us when the user tapped "Restore purchases".
// 'none' can also mean Google Play failed to answer: on Android expo-iap
// returns an empty list in both cases, so the UI must not state it as a fact.
export type RestoreResult = 'restored' | 'pending' | 'none';

type PurchaseContextValue = {
  purchasedPackIds: Set<string>;
  isPurchased: (packId: string) => boolean;
  // Bought with a delayed payment method and not paid yet, so still locked.
  isPaymentPending: (packId: string) => boolean;
  purchasePack: (pack: Pack) => Promise<void>;
  restorePurchases: () => Promise<RestoreResult>;
  // Reconnects if needed, then picks up new purchases and missing prices.
  refreshStore: () => Promise<void>;
  storeProducts: Record<string, StoreProduct>;
  isLoading: boolean;
  isConnected: boolean;
  // False until the on-device cache has been read. Before that, a pack the
  // user owns still looks locked, so don't take anything away from them yet.
  isOwnershipLoaded: boolean;
};

const defaultContextValue: PurchaseContextValue = {
  purchasedPackIds: new Set(FREE_PACK_IDS),
  isPurchased: (id) => FREE_PACK_IDS.has(id),
  isPaymentPending: () => false,
  purchasePack: async () => {},
  restorePurchases: async () => 'none',
  refreshStore: async () => {},
  storeProducts: {},
  isLoading: false,
  isConnected: false,
  isOwnershipLoaded: true,
};

export const PurchaseContext = createContext<PurchaseContextValue>(defaultContextValue);

export function usePurchase() {
  return useContext(PurchaseContext);
}

const packIdsOf = (purchases: StorePurchase[]): string[] =>
  purchases.flatMap(purchase => {
    const pack = PACKS.find(p => p.productId === purchase.productId);
    return pack ? [pack.id] : [];
  });

const readJson = async (key: string): Promise<unknown> => {
  try {
    const value = await AsyncStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};

// Inner provider — only rendered when IAP_AVAILABLE is true.
// Keeping it in a separate component means useIAP (and its imports) are never
// called in an environment where the native module is missing.
function PurchaseContextProviderInner({ children }: { children: React.ReactNode }) {
  // Lazy-require so the import is never evaluated in Expo Go.
  // The top-level fetchProducts/getAvailablePurchases return their results; the
  // useIAP versions only update hook state, and we need the answer itself.
  const { useIAP, ErrorCode, fetchProducts, getAvailablePurchases } = require('expo-iap');

  const [purchasedPackIds, setPurchasedPackIds] = useState<Set<string>>(
    new Set(FREE_PACK_IDS),
  );
  const [pendingPackIds, setPendingPackIds] = useState<Set<string>>(new Set());
  const [storeProducts, setStoreProducts] = useState<Record<string, StoreProduct>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isOwnershipLoaded, setIsOwnershipLoaded] = useState(false);

  // Paid packs only. The ref is the source of truth so async store callbacks
  // never work from a stale render; the state above mirrors it for the UI.
  const ownedPaidIds = useRef<Set<string>>(new Set());
  // Packs the store itself has vouched for since launch. Never relocked.
  const confirmedIds = useRef<Set<string>>(new Set());
  const missingSince = useRef<Record<string, number>>({});
  const finishingTokens = useRef<Set<string>>(new Set());
  const hasPrices = useRef(false);
  const cacheRead = useRef<Promise<void> | null>(null);
  const finishTransactionRef = useRef<
    ((args: { purchase: any; isConsumable?: boolean }) => Promise<void>) | null
  >(null);

  const showOwned = useCallback(() => {
    setPurchasedPackIds(new Set([...FREE_PACK_IDS, ...ownedPaidIds.current]));
  }, []);

  const persistOwned = useCallback(() => {
    AsyncStorage.setItem(
      PURCHASED_PACKS_KEY,
      JSON.stringify([...ownedPaidIds.current]),
    ).catch(() => {});
  }, []);

  const persistMissing = useCallback(() => {
    AsyncStorage.setItem(
      MISSING_SINCE_KEY,
      JSON.stringify(missingSince.current),
    ).catch(() => {});
  }, []);

  const loadCache = useCallback(() => {
    if (!cacheRead.current) {
      cacheRead.current = (async () => {
        const [cached, missing] = await Promise.all([
          readJson(PURCHASED_PACKS_KEY),
          readJson(MISSING_SINCE_KEY),
        ]);
        if (Array.isArray(cached)) {
          // A purchase that landed before this read overwrote the cache with
          // only itself, so write the merged set back.
          const grantedEarly = ownedPaidIds.current.size > 0;
          cached.forEach((id: string) => ownedPaidIds.current.add(id));
          showOwned();
          if (grantedEarly) persistOwned();
        }
        if (missing) {
          missingSince.current = missing as Record<string, number>;
          confirmedIds.current.forEach(id => delete missingSince.current[id]);
          if (confirmedIds.current.size > 0) persistMissing();
        }
        setIsOwnershipLoaded(true);
      })();
    }
    return cacheRead.current;
  }, [showOwned, persistOwned, persistMissing]);

  const grantPacks = useCallback(
    (packIds: string[]) => {
      packIds.forEach(id => confirmedIds.current.add(id));

      const found = packIds.filter(id => id in missingSince.current);
      if (found.length > 0) {
        found.forEach(id => delete missingSince.current[id]);
        persistMissing();
      }

      const added = packIds.filter(id => !ownedPaidIds.current.has(id));
      if (added.length === 0) return;
      added.forEach(id => ownedPaidIds.current.add(id));
      showOwned();
      persistOwned();
    },
    [showOwned, persistOwned, persistMissing],
  );

  const revokePacks = useCallback(
    (packIds: string[]) => {
      packIds.forEach(id => ownedPaidIds.current.delete(id));
      showOwned();
      persistOwned();
    },
    [showOwned, persistOwned],
  );

  // Google refunds any purchase we don't acknowledge within 3 days. If this
  // fails, the next launch or restore sees it unacknowledged and tries again.
  const finishPurchase = useCallback(async (purchase: StorePurchase) => {
    const token = purchase.purchaseToken ?? purchase.productId;
    if (finishingTokens.current.has(token)) return;
    finishingTokens.current.add(token);
    try {
      await finishTransactionRef.current?.({ purchase, isConsumable: false });
    } catch {
      // Retried later, see above.
    } finally {
      finishingTokens.current.delete(token);
    }
  }, []);

  // Apply the store's full list of the user's purchases. Only ever adds packs:
  // see syncOnConnect for the one place that takes them away.
  const applyPurchases = useCallback(
    async (purchases: StorePurchase[]) => {
      const paid = purchases.filter(p => p.purchaseState === 'purchased');
      const owned = packIdsOf(paid);
      const pending = packIdsOf(purchases.filter(p => p.purchaseState === 'pending'));
      grantPacks(owned);
      setPendingPackIds(new Set(pending));
      await Promise.all(
        paid.filter(p => p.isAcknowledgedAndroid === false).map(finishPurchase),
      );
      return { owned, pending };
    },
    [grantPacks, finishPurchase],
  );

  const handlePurchaseSuccess = useCallback(
    async (purchase: StorePurchase) => {
      const packIds = packIdsOf([purchase]);
      if (purchase.purchaseState !== 'purchased') {
        // Delayed payment (e.g. cash at a shop). The store calls us again with
        // 'purchased' once the money arrives; finishing it now is an error.
        if (purchase.purchaseState === 'pending') {
          setPendingPackIds(prev => new Set([...prev, ...packIds]));
        }
        return;
      }
      grantPacks(packIds);
      setPendingPackIds(prev => new Set([...prev].filter(id => !packIds.includes(id))));
      await finishPurchase(purchase);
    },
    [grantPacks, finishPurchase],
  );

  const handlePurchaseError = useCallback((error: any) => {
    if (error?.code !== ErrorCode.UserCancelled) {
      console.warn('[IAP] Purchase error:', error?.message);
    }
  }, [ErrorCode]);

  const {
    connected,
    requestPurchase,
    restorePurchases: iapRestorePurchases,
    finishTransaction,
    reconnect,
  } = useIAP({
    onPurchaseSuccess: handlePurchaseSuccess,
    onPurchaseError: handlePurchaseError,
  });

  useEffect(() => {
    finishTransactionRef.current = finishTransaction;
  }, [finishTransaction]);

  useEffect(() => {
    loadCache();
  }, [loadCache]);

  const loadProducts = useCallback(async (): Promise<boolean> => {
    if (PAID_SKUS.length === 0) return false;
    try {
      const products: { id: string; displayPrice: string }[] =
        (await fetchProducts({ skus: PAID_SKUS, type: 'in-app' })) ?? [];
      const prices = Object.fromEntries(
        products.map(({ id, displayPrice }) => [id, { displayPrice }]),
      );
      setStoreProducts(prev => ({ ...prev, ...prices }));
      if (products.length > 0) hasPrices.current = true;
      return products.length > 0;
    } catch {
      return false;
    }
  }, [fetchProducts]);

  // Relock packs that were refunded or belong to another store account.
  //
  // When Google Play fails to answer, expo-iap returns an empty list instead of
  // an error, which looks exactly like "owns nothing". Locking out someone who
  // paid is far worse than a refunded pack staying open a little longer, so one
  // missing answer only starts a clock. The pack is relocked if a later launch,
  // at least RELOCK_DELAY_MS on, still doesn't find it. Being found resets it.
  const relockMissing = useCallback(
    (missingIds: string[]) => {
      if (missingIds.length === 0) return;
      const now = Date.now();
      const revoked = missingIds.filter(id => {
        missingSince.current[id] ??= now;
        return now - missingSince.current[id] >= RELOCK_DELAY_MS;
      });
      revoked.forEach(id => delete missingSince.current[id]);
      persistMissing();
      if (revoked.length > 0) revokePacks(revoked);
    },
    [revokePacks, persistMissing],
  );

  // Runs once per store connection: load prices, pick up purchases made
  // elsewhere, and check the cached packs against the store.
  const syncOnConnect = useCallback(async () => {
    const productsLoading = loadProducts();
    await loadCache();
    const cachedIds = [...ownedPaidIds.current];
    try {
      await applyPurchases(await getAvailablePurchases());
    } catch {
      return; // Store unreachable: keep trusting the cache.
    }
    // No products means the store isn't really answering, so learn nothing.
    if (!(await productsLoading)) return;
    relockMissing(cachedIds.filter(id => !confirmedIds.current.has(id)));
  }, [loadProducts, loadCache, applyPurchases, relockMissing, getAvailablePurchases]);

  useEffect(() => {
    if (connected) syncOnConnect();
  }, [connected, syncOnConnect]);

  // useIAP connects once at startup and never retries by itself.
  const ensureConnected = useCallback(async () => {
    if (!connected && !(await reconnect())) throw new Error('Store unavailable');
  }, [connected, reconnect]);

  const refreshStore = useCallback(async () => {
    try {
      await ensureConnected();
      if (!hasPrices.current) loadProducts();
      await applyPurchases(await getAvailablePurchases());
    } catch {
      // Still unreachable. Buy and Restore report it if the user tries them.
    }
  }, [ensureConnected, loadProducts, applyPurchases, getAvailablePurchases]);

  // A delayed payment is usually approved while the user is away paying it, and
  // the store's live event can be missed in the background.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refreshStore();
    });
    return () => subscription.remove();
  }, [refreshStore]);

  const purchasePack = useCallback(
    async (pack: Pack) => {
      if (!pack.productId) return;
      setIsLoading(true);
      try {
        await ensureConnected();
        await requestPurchase({
          request: {
            apple: { sku: pack.productId },
            google: { skus: [pack.productId] },
          },
          type: 'in-app',
        });
      } catch (e: any) {
        if (e?.code === ErrorCode.UserCancelled) return;
        if (e?.code === ErrorCode.AlreadyOwned) {
          // Our copy is out of date, so ask the store instead of failing.
          const { owned, pending } = await applyPurchases(await getAvailablePurchases());
          if (owned.includes(pack.id) || pending.includes(pack.id)) return;
        }
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [ensureConnected, requestPurchase, ErrorCode, applyPurchases, getAvailablePurchases],
  );

  const restorePurchases = useCallback(async (): Promise<RestoreResult> => {
    setIsLoading(true);
    try {
      await ensureConnected();
      // On iOS this also forces an App Store account sync.
      await iapRestorePurchases();
      const { owned, pending } = await applyPurchases(await getAvailablePurchases());
      if (owned.length > 0) return 'restored';
      return pending.length > 0 ? 'pending' : 'none';
    } finally {
      setIsLoading(false);
    }
  }, [ensureConnected, iapRestorePurchases, applyPurchases, getAvailablePurchases]);

  const isPurchased = useCallback(
    (packId: string) => purchasedPackIds.has(packId),
    [purchasedPackIds],
  );

  const isPaymentPending = useCallback(
    (packId: string) => pendingPackIds.has(packId) && !purchasedPackIds.has(packId),
    [pendingPackIds, purchasedPackIds],
  );

  return (
    <PurchaseContext.Provider
      value={{
        purchasedPackIds,
        isPurchased,
        isPaymentPending,
        purchasePack,
        restorePurchases,
        refreshStore,
        storeProducts,
        isLoading,
        isConnected: connected,
        isOwnershipLoaded,
      }}
    >
      {children}
    </PurchaseContext.Provider>
  );
}

export function PurchaseContextProvider({ children }: { children: React.ReactNode }) {
  if (!IAP_AVAILABLE) {
    // Running in Expo Go or a build without native IAP support.
    // Free packs are accessible; paid packs remain locked.
    return (
      <PurchaseContext.Provider value={defaultContextValue}>
        {children}
      </PurchaseContext.Provider>
    );
  }

  return <PurchaseContextProviderInner>{children}</PurchaseContextProviderInner>;
}
