/**
 * PurchaseContext Tests
 *
 * QA GUIDE — WHY THIS FILE EXISTS
 * ---------------------------------
 * The PurchaseContext is the bridge between our React state and the native
 * In-App Purchase APIs (StoreKit on iOS, Google Play Billing on Android).
 * It owns three pieces of mission-critical logic that have no second chance
 * to recover if they break in production:
 *
 *   1. Persistence — paid packs must be remembered across app launches.
 *   2. Restore     — a user who reinstalls must get their packs back.
 *   3. Receipts    — finishTransaction MUST be called or Android will leave
 *                    the purchase "pending" forever.
 *
 * We mock the native `expo-iap` module here so these tests run in plain Node
 * with no device, no store account and no real money. We exercise OUR code
 * (state machine, AsyncStorage, callback wiring) by feeding it the same
 * shapes the real native module would send.
 *
 * Rule of thumb: simulate what the store would call back to us, then assert
 * how the context reacts.
 */

import React from 'react';
import { AppState } from 'react-native';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Module mocks ─────────────────────────────────────────────────────────
//
// QA NOTE — Forcing the "native build" code path
// PurchaseContext gates its real provider behind an `IAP_AVAILABLE` flag
// derived from `expo-modules-core`. In a Jest environment, that module
// would normally return no `ExpoIap` and the provider would fall back to
// the Expo-Go-friendly defaults. We mock it here so the inner provider
// (the one that calls useIAP) actually runs.

jest.mock('expo-modules-core', () => ({
  NativeModulesProxy: { ExpoIap: {} },
}));

// Per-test controllable mocks for the IAP hook. We capture the callbacks
// the provider registers (onPurchaseSuccess / onPurchaseError) so tests can
// simulate the store firing them — that's the real "purchase happened" signal.
//
// fetchProducts and getAvailablePurchases are expo-iap's top-level functions,
// which return their results. getAvailablePurchases returns [] both when the
// user owns nothing and when Google Play fails to answer — see "relocking".
const mockFetchProducts = jest.fn().mockResolvedValue([]);
const mockRequestPurchase = jest.fn().mockResolvedValue(undefined);
const mockIapRestorePurchases = jest.fn().mockResolvedValue(undefined);
const mockGetAvailablePurchases = jest.fn().mockResolvedValue([]);
const mockFinishTransaction = jest.fn().mockResolvedValue(undefined);
const mockReconnect = jest.fn().mockResolvedValue(true);

type TestPurchase = {
  productId: string;
  purchaseState: 'pending' | 'purchased' | 'unknown';
  purchaseToken: string;
  isAcknowledgedAndroid: boolean;
};

let capturedOnPurchaseSuccess:
  | ((purchase: TestPurchase) => Promise<void>)
  | null = null;
let capturedOnPurchaseError: ((error: unknown) => void) | null = null;

// Mutable hook state — set in a test BEFORE calling renderHook so the
// useIAP mock returns the shape that scenario needs.
const useIAPState = {
  connected: false as boolean,
};

jest.mock('expo-iap', () => ({
  useIAP: jest.fn(
    (callbacks: {
      onPurchaseSuccess: (p: TestPurchase) => Promise<void>;
      onPurchaseError: (e: unknown) => void;
    }) => {
      capturedOnPurchaseSuccess = callbacks.onPurchaseSuccess;
      capturedOnPurchaseError = callbacks.onPurchaseError;
      return {
        connected: useIAPState.connected,
        requestPurchase: mockRequestPurchase,
        restorePurchases: mockIapRestorePurchases,
        finishTransaction: mockFinishTransaction,
        reconnect: mockReconnect,
      };
    },
  ),
  fetchProducts: (...args: unknown[]) => mockFetchProducts(...args),
  getAvailablePurchases: (...args: unknown[]) => mockGetAvailablePurchases(...args),
  // Same values as the real enum in expo-iap 4.x.
  ErrorCode: {
    UserCancelled: 'user-cancelled',
    AlreadyOwned: 'already-owned',
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(null),
  removeItem: jest.fn().mockResolvedValue(null),
}));

// Import AFTER mocks so the gating + lazy-require resolve to our fakes.
import { PurchaseContextProvider, usePurchase } from '@/context/PurchaseContext';

// ─── Helpers ──────────────────────────────────────────────────────────────

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <PurchaseContextProvider>{children}</PurchaseContextProvider>
);

const HALLOWEEN_SKU = 'com.brenin.whoislying.halloween_pack';
const GEOGRAPHY_SKU = 'com.brenin.whoislying.geography_pack';
const HALLOWEEN_PACK = { id: 'halloween', productId: HALLOWEEN_SKU } as any;
const LIVE_PRODUCTS = [{ id: HALLOWEEN_SKU, displayPrice: 'R$ 9,90' }];

// A purchase as Google Play reports it once it is paid and acknowledged.
const purchase = (overrides: Partial<TestPurchase> = {}): TestPurchase => ({
  productId: HALLOWEEN_SKU,
  purchaseState: 'purchased',
  purchaseToken: 'token-halloween',
  isAcknowledgedAndroid: true,
  ...overrides,
});

// Let every promise the provider started on mount settle.
const settle = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });

// What is saved on the phone. Survives between "launches" within a test.
let disk: Record<string, string> = {};
const cacheHolds = (...packIds: string[]) => {
  disk['@purchased_packs'] = JSON.stringify(packIds);
};

// Start the app from scratch, as after force-closing it.
const launch = async () => {
  const app = renderHook(() => usePurchase(), { wrapper });
  await settle();
  return app;
};

const returnToApp = () =>
  act(async () => {
    const listeners = (AppState.addEventListener as jest.Mock).mock.calls;
    listeners.at(-1)[1]('active');
    await new Promise(resolve => setTimeout(resolve, 0));
  });

beforeEach(() => {
  mockFetchProducts.mockReset().mockResolvedValue([]);
  mockRequestPurchase.mockReset().mockResolvedValue(undefined);
  mockIapRestorePurchases.mockReset().mockResolvedValue(undefined);
  mockGetAvailablePurchases.mockReset().mockResolvedValue([]);
  mockFinishTransaction.mockReset().mockResolvedValue(undefined);
  mockReconnect.mockReset().mockResolvedValue(true);
  disk = {};
  (AsyncStorage.getItem as jest.Mock).mockImplementation(
    async (key: string) => disk[key] ?? null,
  );
  (AsyncStorage.setItem as jest.Mock)
    .mockReset()
    .mockImplementation(async (key: string, value: string) => {
      disk[key] = value;
    });
  jest
    .spyOn(AppState, 'addEventListener')
    .mockReset()
    .mockReturnValue({ remove: jest.fn() } as any);
  useIAPState.connected = false;
  capturedOnPurchaseSuccess = null;
  capturedOnPurchaseError = null;
});

// ─── Tests ────────────────────────────────────────────────────────────────

describe('PurchaseContext', () => {
  test('reports free packs as owned and paid packs as locked on mount', async () => {
    const { result } = renderHook(() => usePurchase(), { wrapper });

    // The free base pack is hard-wired into FREE_PACK_IDS — should be owned
    // from the moment the provider mounts, with no I/O needed.
    expect(result.current.isPurchased('base')).toBe(true);
    // Paid packs start locked until the user buys or restores them.
    expect(result.current.isPurchased('halloween')).toBe(false);
    await settle();
  });

  test('hydrates paid packs cached in AsyncStorage on mount', async () => {
    // Simulate a returning user: their owned-packs cache contains halloween.
    // The provider's first-mount effect should read this and mark it owned.
    cacheHolds('halloween');

    const { result } = renderHook(() => usePurchase(), { wrapper });

    await waitFor(() => {
      expect(result.current.isPurchased('halloween')).toBe(true);
    });
  });

  test('fetches product details once the store connection is up', async () => {
    // The store can be unreachable for an arbitrary amount of time on startup.
    // We only ask for product prices once `connected` flips true — verify that.
    useIAPState.connected = true;

    renderHook(() => usePurchase(), { wrapper });

    await waitFor(() => {
      expect(mockFetchProducts).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'in-app' }),
      );
    });
  });

  test('on purchase success: marks pack owned, persists it, finishes the transaction', async () => {
    const { result } = renderHook(() => usePurchase(), { wrapper });

    // Pretend the native store just notified us that the user paid.
    await act(async () => {
      await capturedOnPurchaseSuccess!(purchase({ isAcknowledgedAndroid: false }));
    });

    // Local state reflects ownership.
    expect(result.current.isPurchased('halloween')).toBe(true);
    // AsyncStorage was updated so the next launch remembers this.
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@purchased_packs',
      JSON.stringify(['halloween']),
    );
    // finishTransaction MUST be called or Android will keep retrying the
    // pending purchase forever and the user will be charged but stuck.
    expect(mockFinishTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        isConsumable: false,
        purchase: expect.objectContaining({ productId: HALLOWEEN_SKU }),
      }),
    );
  });

  test('connecting to the store unlocks packs bought on another install', async () => {
    // The store returned the user's existing entitlements (typical after
    // a reinstall or device switch). The provider should fold these into
    // its owned set automatically — that's the entire restore guarantee.
    useIAPState.connected = true;
    mockGetAvailablePurchases.mockResolvedValue([purchase()]);

    const { result } = renderHook(() => usePurchase(), { wrapper });

    await waitFor(() => {
      expect(result.current.isPurchased('halloween')).toBe(true);
    });
  });

  test('purchasePack issues the request with both apple and google SKU shapes', async () => {
    const { result } = renderHook(() => usePurchase(), { wrapper });

    await act(async () => {
      await result.current.purchasePack({
        id: 'halloween',
        productId: HALLOWEEN_SKU,
      } as any);
    });

    // iOS uses `apple.sku` (singular), Android uses `google.skus` (array).
    // Forgetting either breaks the buy flow on that platform with a silent
    // no-op — regression-test the exact shape.
    expect(mockRequestPurchase).toHaveBeenCalledWith({
      request: {
        apple: { sku: HALLOWEEN_SKU },
        google: { skus: [HALLOWEEN_SKU] },
      },
      type: 'in-app',
    });
  });

  // ─── Step 1b: error handling, restore, and edge cases ───────────────────
  //
  // The native store fires two kinds of failure: deliberate ("user tapped
  // Cancel") and accidental ("network died mid-flow"). We treat them
  // differently — cancels are silent, real errors bubble up so the UI can
  // show an alert. These tests pin that contract.

  test('purchasePack stays silent when the user cancels the native sheet', async () => {
    // Real expo-iap fires this rejection when the user taps "Cancel" in the
    // platform store sheet. The provider must swallow it — propagating
    // would cause the UI to show a scary "Purchase failed" alert for a
    // perfectly normal user action.
    mockRequestPurchase.mockRejectedValueOnce({ code: 'user-cancelled' });
    const { result } = renderHook(() => usePurchase(), { wrapper });

    await act(async () => {
      await result.current.purchasePack({
        id: 'halloween',
        productId: HALLOWEEN_SKU,
      } as any);
    });

    // No throw escaped to here, AND state is untouched (no accidental ownership).
    expect(result.current.isPurchased('halloween')).toBe(false);
  });

  test('purchasePack rethrows non-cancel errors so callers can show feedback', async () => {
    // A network failure (or any other non-cancel error) must propagate so
    // PackCard's catch block can show "Purchase failed — try again." If we
    // swallow these, the user thinks the buy worked when it didn't.
    const networkError = { code: 'network-error', message: 'no network' };
    mockRequestPurchase.mockRejectedValueOnce(networkError);
    const { result } = renderHook(() => usePurchase(), { wrapper });

    let caught: any;
    await act(async () => {
      try {
        await result.current.purchasePack({
          id: 'halloween',
          productId: HALLOWEEN_SKU,
        } as any);
      } catch (e) {
        caught = e;
      }
    });

    expect(caught).toMatchObject({ code: 'network-error' });
  });

  test('cancel errors from the native callback are not logged', async () => {
    // The provider also gets notified via the `onPurchaseError` callback (in
    // addition to the rejected promise from requestPurchase). Cancels there
    // must stay out of the console so we don't pollute Sentry/log dashboards
    // with normal user behavior.
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    renderHook(() => usePurchase(), { wrapper });
    await settle();

    act(() => {
      capturedOnPurchaseError!({ code: 'user-cancelled', message: 'cancelled' });
    });

    expect(warnSpy).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  test('real failures from the native callback ARE logged for debugging', async () => {
    // Inverse of the previous test — when a real failure comes through the
    // callback we WANT to see it in logs so we can debug store/network issues.
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    renderHook(() => usePurchase(), { wrapper });
    await settle();

    act(() => {
      capturedOnPurchaseError!({
        code: 'network-error',
        message: 'lost connection to store',
      });
    });

    expect(warnSpy).toHaveBeenCalledWith(
      '[IAP] Purchase error:',
      'lost connection to store',
    );
    warnSpy.mockRestore();
  });

  test('builds a SKU → displayPrice map when the store returns products', async () => {
    // PackCard reads this map to render "$2.99 / R$ 9,90 / etc." — localised
    // by the store, not us. If this mapping breaks, every paid pack falls
    // back to the hard-coded "$2.99" placeholder.
    useIAPState.connected = true;
    mockFetchProducts.mockResolvedValue([
      { id: HALLOWEEN_SKU, displayPrice: '$2.99' },
      { id: GEOGRAPHY_SKU, displayPrice: 'R$ 9,90' },
    ]);

    const { result } = renderHook(() => usePurchase(), { wrapper });

    await waitFor(() => {
      expect(result.current.storeProducts[HALLOWEEN_SKU]).toEqual({
        displayPrice: '$2.99',
      });
    });
    expect(
      result.current.storeProducts[GEOGRAPHY_SKU],
    ).toEqual({ displayPrice: 'R$ 9,90' });
  });

  test('restorePurchases() delegates to the native restore implementation', async () => {
    // Thin wrapper, but if someone refactors the rename ("iapRestorePurchases"
    // → "restorePurchases") wrong, the user-visible "Restore" button silently
    // stops working. Pin the delegation.
    const { result } = renderHook(() => usePurchase(), { wrapper });

    await act(async () => {
      await result.current.restorePurchases();
    });

    expect(mockIapRestorePurchases).toHaveBeenCalled();
  });

  test('finishes the transaction even for SKUs we no longer recognise', async () => {
    // Worst case: the store sends a productId we've since removed from the
    // app (an old promo SKU, or a renamed pack). We can't credit the user
    // anything, but we MUST still finish the transaction — otherwise Android
    // will retry the pending purchase on every launch.
    const { result } = renderHook(() => usePurchase(), { wrapper });

    await act(async () => {
      await capturedOnPurchaseSuccess!(
        purchase({ productId: 'com.brenin.whoislying.unknown_pack' }),
      );
    });

    expect(mockFinishTransaction).toHaveBeenCalled();
    // Local state unchanged — no fake ownership granted.
    expect(result.current.purchasedPackIds.has('unknown_pack')).toBe(false);
  });

  // ─── Delayed payments ───────────────────────────────────────────────────

  describe('delayed payments', () => {
    test('a pending purchase stays locked, is not finished, and shows as pending', async () => {
      const { result } = renderHook(() => usePurchase(), { wrapper });

      await act(async () => {
        await capturedOnPurchaseSuccess!(purchase({ purchaseState: 'pending' }));
      });

      expect(result.current.isPurchased('halloween')).toBe(false);
      expect(result.current.isPaymentPending('halloween')).toBe(true);
      expect(mockFinishTransaction).not.toHaveBeenCalled();
      expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    });

    test('the pack unlocks when the store later reports the payment', async () => {
      const { result } = renderHook(() => usePurchase(), { wrapper });

      await act(async () => {
        await capturedOnPurchaseSuccess!(purchase({ purchaseState: 'pending' }));
        await capturedOnPurchaseSuccess!(purchase({ isAcknowledgedAndroid: false }));
      });

      expect(result.current.isPurchased('halloween')).toBe(true);
      expect(result.current.isPaymentPending('halloween')).toBe(false);
      expect(mockFinishTransaction).toHaveBeenCalledTimes(1);
    });
  });

  // ─── Coming back to the app ─────────────────────────────────────────────

  describe('returning to the app', () => {
    test('unlocks a delayed payment approved while the user was away', async () => {
      useIAPState.connected = true;
      mockGetAvailablePurchases.mockResolvedValue([
        purchase({ purchaseState: 'pending' }),
      ]);
      const { result } = await launch();
      expect(result.current.isPaymentPending('halloween')).toBe(true);

      mockGetAvailablePurchases.mockResolvedValue([
        purchase({ isAcknowledgedAndroid: false }),
      ]);
      await returnToApp();

      expect(result.current.isPurchased('halloween')).toBe(true);
      expect(result.current.isPaymentPending('halloween')).toBe(false);
      expect(mockFinishTransaction).toHaveBeenCalledTimes(1);
    });

    test('lets the user buy again after a delayed payment was declined', async () => {
      useIAPState.connected = true;
      mockGetAvailablePurchases.mockResolvedValue([
        purchase({ purchaseState: 'pending' }),
      ]);
      const { result } = await launch();

      mockGetAvailablePurchases.mockResolvedValue([]);
      await returnToApp();

      expect(result.current.isPurchased('halloween')).toBe(false);
      expect(result.current.isPaymentPending('halloween')).toBe(false);
    });

    test('never locks a pack', async () => {
      cacheHolds('halloween');
      useIAPState.connected = true;
      mockFetchProducts.mockResolvedValue(LIVE_PRODUCTS);
      const { result } = await launch();
      await returnToApp();
      expect(result.current.isPurchased('halloween')).toBe(true);
    });
  });

  test('prices missed by an offline launch load once the store is refreshed', async () => {
    useIAPState.connected = true;
    // Offline, expo-iap rejects the product request.
    mockFetchProducts.mockRejectedValueOnce(new Error('offline'));
    const { result } = await launch();
    expect(result.current.storeProducts).toEqual({});

    mockFetchProducts.mockResolvedValue(LIVE_PRODUCTS);
    await act(async () => {
      await result.current.refreshStore();
    });
    await settle();
    expect(result.current.storeProducts[HALLOWEEN_SKU]).toEqual({
      displayPrice: 'R$ 9,90',
    });

    await act(async () => {
      await result.current.refreshStore();
    });
    expect(mockFetchProducts).toHaveBeenCalledTimes(2);
  });

  // ─── Acknowledging purchases found later ────────────────────────────────
  //
  // If the app dies between "paid" and finishTransaction, Google refunds the
  // user after 3 days unless a later launch finishes the job.

  describe('unacknowledged purchases', () => {
    test('are finished when found on launch', async () => {
      useIAPState.connected = true;
      mockGetAvailablePurchases.mockResolvedValue([
        purchase({ isAcknowledgedAndroid: false }),
      ]);

      renderHook(() => usePurchase(), { wrapper });
      await settle();

      expect(mockFinishTransaction).toHaveBeenCalledTimes(1);
      expect(mockFinishTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ isConsumable: false }),
      );
    });

    test('are retried by restore when finishing failed on launch', async () => {
      useIAPState.connected = true;
      mockGetAvailablePurchases.mockResolvedValue([
        purchase({ isAcknowledgedAndroid: false }),
      ]);
      mockFinishTransaction.mockRejectedValueOnce(new Error('offline'));

      const { result } = renderHook(() => usePurchase(), { wrapper });
      await settle();
      await act(async () => {
        await result.current.restorePurchases();
      });

      expect(mockFinishTransaction).toHaveBeenCalledTimes(2);
      expect(result.current.isPurchased('halloween')).toBe(true);
    });

    test('already acknowledged purchases are left alone', async () => {
      useIAPState.connected = true;
      mockGetAvailablePurchases.mockResolvedValue([purchase()]);

      renderHook(() => usePurchase(), { wrapper });
      await settle();

      expect(mockFinishTransaction).not.toHaveBeenCalled();
    });
  });

  // ─── Relocking ──────────────────────────────────────────────────────────
  //
  // Refunds and account switches must take packs away, but a paying user must
  // never lose one because Google Play had a bad moment. A failed query looks
  // exactly like an empty one, so a pack has to be missing on two launches at
  // least an hour apart, with the store answering product requests both times.

  describe('relocking', () => {
    const HOUR = 60 * 60 * 1000;
    let now = 0;

    beforeEach(() => {
      now = 1_800_000_000_000;
      jest.spyOn(Date, 'now').mockImplementation(() => now);
      cacheHolds('halloween', 'geography');
      useIAPState.connected = true;
      mockFetchProducts.mockResolvedValue(LIVE_PRODUCTS);
      storeOwns(GEOGRAPHY_SKU);
    });
    afterEach(() => jest.spyOn(Date, 'now').mockRestore());

    const storeOwns = (...skus: string[]) =>
      mockGetAvailablePurchases.mockResolvedValue(
        skus.map(productId => purchase({ productId, purchaseToken: productId })),
      );
    const ownsHalloweenAfterLaunch = async () => {
      const { result, unmount } = await launch();
      const owned = result.current.isPurchased('halloween');
      unmount();
      return owned;
    };

    test('a refunded pack is relocked on a later launch, others stay', async () => {
      expect(await ownsHalloweenAfterLaunch()).toBe(true);

      now += HOUR;
      const { result } = await launch();
      expect(result.current.isPurchased('halloween')).toBe(false);
      expect(result.current.isPurchased('geography')).toBe(true);
      expect(JSON.parse(disk['@purchased_packs'])).toEqual(['geography']);
    });

    test('relaunching a few times during one outage does not relock', async () => {
      storeOwns();
      for (let i = 0; i < 4; i++) {
        expect(await ownsHalloweenAfterLaunch()).toBe(true);
        now += 10 * 60 * 1000;
      }
    });

    test('a healthy launch in between starts the clock again', async () => {
      storeOwns();
      await ownsHalloweenAfterLaunch();

      now += HOUR;
      storeOwns(HALLOWEEN_SKU, GEOGRAPHY_SKU);
      await ownsHalloweenAfterLaunch();

      now += HOUR;
      storeOwns();
      expect(await ownsHalloweenAfterLaunch()).toBe(true);
    });

    test('a successful restore starts the clock again', async () => {
      storeOwns();
      const { result, unmount } = await launch();
      storeOwns(HALLOWEEN_SKU, GEOGRAPHY_SKU);
      await act(async () => {
        await result.current.restorePurchases();
      });
      unmount();

      now += HOUR;
      storeOwns();
      expect(await ownsHalloweenAfterLaunch()).toBe(true);
    });

    test.each([
      ['returns no products', () => mockFetchProducts.mockResolvedValue([])],
      [
        'fails the product request',
        () => mockFetchProducts.mockRejectedValue(new Error('offline')),
      ],
      [
        'fails the purchase query',
        () => mockGetAvailablePurchases.mockRejectedValue(new Error('down')),
      ],
      [
        'never connects',
        () => {
          useIAPState.connected = false;
        },
      ],
    ])('packs survive any number of launches when the store %s', async (_, breakStore) => {
      storeOwns();
      breakStore();
      for (let i = 0; i < 3; i++) {
        expect(await ownsHalloweenAfterLaunch()).toBe(true);
        now += 48 * HOUR;
      }
    });

    test('an empty answer to restore never locks a pack', async () => {
      storeOwns();
      await ownsHalloweenAfterLaunch();
      now += HOUR;
      useIAPState.connected = false;
      const { result } = await launch();

      await act(async () => {
        await result.current.restorePurchases();
      });
      expect(result.current.isPurchased('halloween')).toBe(true);
    });
  });

  // ─── What restore reports back ──────────────────────────────────────────

  describe('restore result', () => {
    const restore = async () => {
      const { result } = renderHook(() => usePurchase(), { wrapper });
      let outcome: unknown;
      await act(async () => {
        outcome = await result.current.restorePurchases().catch(e => e);
      });
      return outcome;
    };

    test("is 'restored' when the store has a paid purchase", async () => {
      mockGetAvailablePurchases.mockResolvedValue([purchase()]);
      expect(await restore()).toBe('restored');
    });

    test("is 'none' when the store has nothing", async () => {
      expect(await restore()).toBe('none');
    });

    test("is 'pending' when the only purchase is unpaid", async () => {
      mockGetAvailablePurchases.mockResolvedValue([
        purchase({ purchaseState: 'pending' }),
      ]);
      expect(await restore()).toBe('pending');
    });

    test('fails when the store cannot be reached', async () => {
      mockReconnect.mockResolvedValue(false);
      expect(await restore()).toBeInstanceOf(Error);
      expect(mockIapRestorePurchases).not.toHaveBeenCalled();
    });
  });

  // ─── Buying ─────────────────────────────────────────────────────────────

  describe('buying', () => {
    const buy = async (result: { current: ReturnType<typeof usePurchase> }) => {
      let error: any;
      await act(async () => {
        await result.current.purchasePack(HALLOWEEN_PACK).catch(e => {
          error = e;
        });
      });
      return error;
    };

    test('reconnects first when the store was unreachable at launch', async () => {
      const { result } = await launch();
      expect(await buy(result)).toBeUndefined();
      expect(mockReconnect).toHaveBeenCalledTimes(1);
      expect(mockRequestPurchase).toHaveBeenCalledTimes(1);
    });

    test('fails when the store is still unreachable', async () => {
      mockReconnect.mockResolvedValue(false);
      const { result } = await launch();
      expect(await buy(result)).toBeInstanceOf(Error);
      expect(mockRequestPurchase).not.toHaveBeenCalled();
      expect(result.current.isLoading).toBe(false);
    });

    test('is marked as loading until the store sheet closes', async () => {
      useIAPState.connected = true;
      let closeSheet: () => void = () => {};
      mockRequestPurchase.mockReturnValue(
        new Promise<void>(resolve => {
          closeSheet = resolve;
        }),
      );
      const { result } = await launch();

      act(() => {
        result.current.purchasePack(HALLOWEEN_PACK);
      });
      expect(result.current.isLoading).toBe(true);

      await act(async () => closeSheet());
      expect(result.current.isLoading).toBe(false);
    });

    test("'already owned' for an unpaid pack shows it as pending, without an error", async () => {
      mockRequestPurchase.mockRejectedValueOnce({ code: 'already-owned' });
      mockGetAvailablePurchases.mockResolvedValue([
        purchase({ purchaseState: 'pending' }),
      ]);
      const { result } = await launch();
      expect(await buy(result)).toBeUndefined();
      expect(result.current.isPurchased('halloween')).toBe(false);
      expect(result.current.isPaymentPending('halloween')).toBe(true);
    });

    test("'already owned' that the store does not confirm is still an error", async () => {
      mockRequestPurchase.mockRejectedValueOnce({ code: 'already-owned' });
      const { result } = await launch();
      expect(await buy(result)).toMatchObject({ code: 'already-owned' });
      expect(result.current.isPurchased('halloween')).toBe(false);
    });
  });

  // ─── Edge cases ─────────────────────────────────────────────────────────

  test('buying a pack the store says is already owned unlocks it', async () => {
    mockRequestPurchase.mockRejectedValueOnce({ code: 'already-owned' });
    mockGetAvailablePurchases.mockResolvedValue([purchase()]);
    const { result } = renderHook(() => usePurchase(), { wrapper });

    await act(async () => {
      await result.current.purchasePack(HALLOWEEN_PACK);
    });

    expect(result.current.isPurchased('halloween')).toBe(true);
  });

  test('a purchase that lands before the cache is read does not wipe other packs', async () => {
    let finishRead: (value: string) => void = () => {};
    const slowRead = new Promise<string>(resolve => {
      finishRead = resolve;
    });
    (AsyncStorage.getItem as jest.Mock).mockImplementation(async (key: string) =>
      key === '@purchased_packs' ? slowRead : null,
    );
    const { result } = renderHook(() => usePurchase(), { wrapper });
    expect(result.current.isOwnershipLoaded).toBe(false);

    await act(async () => {
      await capturedOnPurchaseSuccess!(purchase());
      finishRead(JSON.stringify(['geography']));
    });

    expect(result.current.isOwnershipLoaded).toBe(true);
    expect(JSON.parse(disk['@purchased_packs']).sort()).toEqual([
      'geography',
      'halloween',
    ]);
  });
});
