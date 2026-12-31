/**
 * Runs PurchaseContext on the real expo-iap JavaScript. Only the native Android
 * module is faked, following ExpoIapModule.kt. PurchaseContext.test.tsx fakes
 * the whole library, so it cannot notice if we misuse the library itself.
 */
import React from 'react';
import { Platform } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';

type NativePurchase = Record<string, unknown>;

const mockDisk: Record<string, string> = {};
const mockPlay = {
  reachable: true,
  purchaseQueryFails: false,
  purchases: [] as NativePurchase[],
  acknowledged: [] as string[],
  listeners: {} as Record<string, (payload: unknown) => void>,
};

const mockNative = {
  addListener: (event: string, listener: (payload: unknown) => void) => {
    mockPlay.listeners[event] = listener;
    return { remove: () => delete mockPlay.listeners[event] };
  },
  removeListener: () => {},
  initConnection: async () => {
    if (!mockPlay.reachable) {
      throw Object.assign(new Error('no billing'), { code: 'init-connection' });
    }
    return true;
  },
  endConnection: async () => true,
  fetchProducts: async (_type: string, skus: string[]) =>
    skus.map(id => ({ id, platform: 'android', displayPrice: 'R$ 14,90' })),
  // The native side answers a failed query with an empty list, not an error.
  getAvailableItems: async () =>
    mockPlay.purchaseQueryFails ? [] : mockPlay.purchases,
  requestPurchase: async () => {
    const bought = halloween({ isAcknowledgedAndroid: false });
    mockPlay.purchases = [bought];
    mockPlay.listeners['purchase-updated']?.(bought);
    return [bought];
  },
  acknowledgePurchaseAndroid: async (token: string) => {
    mockPlay.acknowledged.push(token);
    return true;
  },
};

jest.mock('expo-modules-core', () => {
  // Imports run before `mockNative` is assigned, so look it up on use.
  const lazyNative = new Proxy(
    {},
    { get: (_, name) => mockNative[name as keyof typeof mockNative] }
  );
  return {
    ...jest.requireActual('expo-modules-core'),
    requireNativeModule: () => lazyNative,
    requireOptionalNativeModule: () => lazyNative,
  };
});
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async (key: string) => mockDisk[key] ?? null,
  setItem: async (key: string, value: string) => {
    mockDisk[key] = value;
  },
}));

import { PurchaseContextProvider, usePurchase } from '@/context/PurchaseContext';
import { PACKS } from '@/data/packs';

const HALLOWEEN = PACKS.find(p => p.id === 'halloween')!;

function halloween(overrides: NativePurchase = {}): NativePurchase {
  return {
    id: 'order-1',
    productId: HALLOWEEN.productId,
    platform: 'android',
    store: 'google',
    purchaseState: 'purchased',
    purchaseToken: 'token-1',
    isAcknowledgedAndroid: true,
    isAutoRenewing: false,
    quantity: 1,
    transactionDate: 1,
    ...overrides,
  };
}

const settle = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 20));
  });

const launch = async () => {
  const app = renderHook(() => usePurchase(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <PurchaseContextProvider>{children}</PurchaseContextProvider>
    ),
  });
  await settle();
  return app;
};

const buy = async (app: Awaited<ReturnType<typeof launch>>) => {
  let error: any;
  await act(async () => {
    await app.result.current.purchasePack(HALLOWEEN).catch(e => {
      error = e;
    });
  });
  await settle();
  return error;
};

beforeEach(() => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  Object.keys(mockDisk).forEach(key => delete mockDisk[key]);
  Object.assign(mockPlay, {
    reachable: true,
    purchaseQueryFails: false,
    purchases: [],
    acknowledged: [],
    listeners: {},
  });
});
afterEach(() => jest.restoreAllMocks());

test('buying unlocks, acknowledges, and is still owned after an offline relaunch', async () => {
  const app = await launch();
  expect(await buy(app)).toBeUndefined();
  expect(app.result.current.isPurchased('halloween')).toBe(true);
  expect(mockPlay.acknowledged).toEqual(['token-1']);
  app.unmount();
  await settle();

  mockPlay.reachable = false;
  const offline = await launch();
  expect(offline.result.current.isPurchased('halloween')).toBe(true);
});

test('a purchase never acknowledged before the app closed is acknowledged on launch', async () => {
  mockPlay.purchases = [halloween({ isAcknowledgedAndroid: false })];
  const app = await launch();
  expect(app.result.current.isPurchased('halloween')).toBe(true);
  expect(mockPlay.acknowledged).toEqual(['token-1']);
});

test('a failed purchase query with prices loading does not relock an owner', async () => {
  mockDisk['@purchased_packs'] = JSON.stringify(['halloween']);
  mockPlay.purchases = [halloween()];
  mockPlay.purchaseQueryFails = true;

  const app = await launch();

  expect(app.result.current.storeProducts[HALLOWEEN.productId!]).toEqual({
    displayPrice: 'R$ 14,90',
  });
  expect(app.result.current.isPurchased('halloween')).toBe(true);
  expect(JSON.parse(mockDisk['@purchased_packs'])).toEqual(['halloween']);
});

test('buying recovers when the store was unreachable at launch', async () => {
  mockPlay.reachable = false;
  const app = await launch();
  expect(await buy(app)).toBeInstanceOf(Error);

  mockPlay.reachable = true;
  expect(await buy(app)).toBeUndefined();
  expect(app.result.current.isPurchased('halloween')).toBe(true);
  expect(app.result.current.storeProducts).not.toEqual({});
});
