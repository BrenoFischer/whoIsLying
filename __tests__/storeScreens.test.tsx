/* eslint-disable react/display-name -- the components here are jest mocks */
import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import CreateGame from '@/app/createGame';
import Store from '@/app/store';
import CharacterPicker from '@/components/characterPicker';
import { GameContext } from '@/context/GameContext';
import { HistoryContext } from '@/context/HistoryContext';
import { PurchaseContext } from '@/context/PurchaseContext';
import { characters } from '@/data/imagesData';
import en from '@/translations/en.json';
import pt from '@/translations/pt.json';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(null),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
  MaterialIcons: () => null,
}));
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);
jest.mock('@/translations', () => ({
  useTranslation: () => ({ t: (key: string) => key, language: 'en' }),
}));
jest.mock('@/components/screenLayout', () => {
  const { View } = require('react-native');
  return ({ header, footer, children }: any) => (
    <View>
      {header}
      {children}
      {footer}
    </View>
  );
});
jest.mock('@/components/modal', () => ({ modalVisible, children }: any) =>
  modalVisible ? children : null
);
jest.mock('@/components/sideBarMenu', () => () => null);
jest.mock('@/components/configMenu', () => () => null);
jest.mock('@/components/savedPlayersList', () => () => null);
// Stands in for the history list: pressing it loads one past group.
jest.mock('@/components/matchHistory', () => ({ onSelectGroup }: any) => {
  const { Text } = require('react-native');
  const group = {
    players: [
      { savedPlayerId: 'ana', name: 'Ana' },
      { savedPlayerId: 'bia', name: 'Bia' },
      { savedPlayerId: 'caio', name: 'Caio' },
    ],
  };
  return <Text onPress={() => onSelectGroup(group)}>load group</Text>;
});
jest.mock('@/components/flipCard', () => {
  const { forwardRef } = require('react');
  const { View } = require('react-native');
  return forwardRef(({ front, back }: any, _ref: any) => (
    <View>
      {front}
      {back}
    </View>
  ));
});

const context = (overrides = {}) => ({
  purchasedPackIds: new Set(['base']),
  isPurchased: (id: string) => id === 'base',
  isPaymentPending: () => false,
  purchasePack: jest.fn().mockResolvedValue(undefined),
  restorePurchases: jest.fn().mockResolvedValue('none'),
  refreshStore: jest.fn().mockResolvedValue(undefined),
  storeProducts: {},
  isLoading: false,
  isConnected: true,
  isOwnershipLoaded: true,
  ...overrides,
});

const renderWith = (ui: React.ReactElement, value = context()) =>
  render(
    <PurchaseContext.Provider value={value as any}>
      {ui}
    </PurchaseContext.Provider>
  );

beforeEach(() => jest.clearAllMocks());

describe('Store: restore message', () => {
  test.each([
    ['restored', 'Purchases restored'],
    ['pending', 'Payment pending'],
    ['none', 'No purchases found'],
    [new Error('offline'), 'Restore failed'],
  ])('%s shows "%s"', async (outcome, title) => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const restorePurchases =
      outcome instanceof Error
        ? jest.fn().mockRejectedValue(outcome)
        : jest.fn().mockResolvedValue(outcome);
    renderWith(<Store />, context({ restorePurchases }));

    fireEvent.press(screen.getByText('Restore purchases'));
    await act(async () => {
      fireEvent.press(screen.getByText('Restore now'));
    });

    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0][0]).toBe(title);
    [title, alert.mock.calls[0][1] as string].forEach(key => {
      expect(en).toHaveProperty([key]);
      expect(pt).toHaveProperty([key]);
    });
  });
});

describe('Store: pack cards', () => {
  const halloweenPrice = {
    'com.brenin.whoislying.halloween_pack': { displayPrice: 'R$ 14,90' },
  };

  test('opening the Store refreshes it', () => {
    const refreshStore = jest.fn().mockResolvedValue(undefined);
    renderWith(<Store />, context({ refreshStore }));
    expect(refreshStore).toHaveBeenCalledTimes(1);
  });

  test('shows the real price, and an alert when buying fails', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const purchasePack = jest.fn().mockRejectedValue(new Error('declined'));
    renderWith(
      <Store />,
      context({ purchasePack, storeProducts: halloweenPrice })
    );

    await act(async () => {
      fireEvent.press(screen.getByText('Buy now!  R$ 14,90'));
    });

    expect(purchasePack.mock.calls[0][0].id).toBe('halloween');
    expect(alert).toHaveBeenCalledWith('Purchase failed', 'Please try again.');
  });

  test('cannot be bought while another store operation is running', () => {
    const purchasePack = jest.fn();
    renderWith(<Store />, context({ purchasePack, isLoading: true }));

    expect(screen.queryByText(/Buy now!/)).toBeNull();
    screen
      .getAllByText('Processing...')
      .forEach(button => fireEvent.press(button));
    expect(purchasePack).not.toHaveBeenCalled();
  });

  test('an owned pack shows Owned and no Buy button', () => {
    renderWith(<Store />, context({ isPurchased: () => true }));
    expect(screen.getAllByText('Owned')).toHaveLength(3);
    expect(screen.queryByText(/Buy now!/)).toBeNull();
  });
});

test('Store: a pack waiting for payment cannot be bought again', () => {
  const purchasePack = jest.fn();
  renderWith(
    <Store />,
    context({
      purchasePack,
      isPaymentPending: (id: string) => id === 'halloween',
    })
  );

  fireEvent.press(screen.getByText('Payment pending'));
  expect(purchasePack).not.toHaveBeenCalled();
});

describe('CharacterPicker', () => {
  const free = characters.filter(c => c.theme !== 'halloween');

  test('a locked character opens the Store instead of being selected', () => {
    const onSelect = jest.fn();
    const onOpenStore = jest.fn();
    // Pass every character, as a caller that forgot to filter would.
    renderWith(
      <CharacterPicker
        availableCharacters={characters}
        onSelect={onSelect}
        onOpenStore={onOpenStore}
        themeFilter="halloween"
      />
    );

    fireEvent.press(screen.getByLabelText('ghost, Get Pack'));

    expect(onSelect).not.toHaveBeenCalled();
    expect(onOpenStore).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith('/store');
  });

  test('a free character is selected as before', () => {
    const onSelect = jest.fn();
    renderWith(
      <CharacterPicker availableCharacters={free} onSelect={onSelect} />
    );

    fireEvent.press(screen.getByLabelText('breno'));
    expect(onSelect).toHaveBeenCalledWith('breno');
    expect(router.push).not.toHaveBeenCalled();
  });

  test('owners can select pack characters', () => {
    const onSelect = jest.fn();
    renderWith(
      <CharacterPicker
        availableCharacters={characters}
        onSelect={onSelect}
        themeFilter="halloween"
      />,
      context({ isPurchased: () => true })
    );

    fireEvent.press(screen.getByLabelText('ghost'));
    expect(onSelect).toHaveBeenCalledWith('ghost');
  });
});

describe('CreateGame: characters from a locked pack', () => {
  const player = (id: string, character: string) => ({
    id,
    name: id,
    theme: 'halloween',
    character,
    score: 7,
    matchScore: { scoreEvents: [], totalScore: 0 },
  });
  const createGame = jest.fn();
  const savedPlayers = ['ana', 'bia', 'caio'].map((id, i) => ({
    id,
    name: id,
    preferredCharacter: ['ghost', 'breno', 'witch'][i],
    preferredTheme: 'halloween',
  }));

  const screenFor = (purchase: ReturnType<typeof context>, category = 'foods') => (
    <PurchaseContext.Provider value={purchase as any}>
      <GameContext.Provider
        value={
          {
            game: {
              players: [
                player('ana', 'ghost'),
                player('bia', 'breno'),
                player('caio', 'witch'),
              ],
              category,
              config: { numberOfImpostors: 1, randomImpostors: false },
            },
            createGame,
            setCurrentScreen: jest.fn(),
            setNumberOfImpostors: jest.fn(),
            setRandomImpostors: jest.fn(),
          } as any
        }
      >
        <HistoryContext.Provider
          value={
            {
              savedPlayers,
              getSavedPlayerByName: jest.fn(),
              getAutoDeleteCandidates: () => [],
              commitAutoSave: jest.fn(),
            } as any
          }
        >
          <CreateGame />
        </HistoryContext.Provider>
      </GameContext.Provider>
    </PurchaseContext.Provider>
  );

  const startedWith = () => {
    fireEvent.press(screen.getByText('Create game'));
    return createGame.mock.calls[0][0].map((p: any) => p.character);
  };
  const isHalloween = (name: string) =>
    characters.find(c => c.name === name)!.theme === 'halloween';

  test('are swapped for different free ones, keeping scores', () => {
    render(screenFor(context()));

    const used = startedWith();
    expect(used.some(isHalloween)).toBe(false);
    expect(used[1]).toBe('breno');
    expect(new Set(used).size).toBe(3);
    expect(createGame.mock.calls[0][0][0].score).toBe(7);
  });

  test('stay put for an owner whose purchases are still loading', () => {
    const { rerender } = render(
      screenFor(context({ isOwnershipLoaded: false }))
    );
    rerender(screenFor(context({ isPurchased: () => true })));

    expect(startedWith()).toEqual(['ghost', 'breno', 'witch']);
  });

  test('are not brought back by loading a past group', () => {
    render(screenFor(context()));
    fireEvent.press(screen.getByText('load group'));

    const used = startedWith();
    expect(used.some(isHalloween)).toBe(false);
    expect(new Set(used).size).toBe(3);
    // Bia's own character is free, so finding ones for the others leaves it.
    expect(used[1]).toBe('breno');
  });

  test('a category relocked since it was chosen has to be chosen again', () => {
    render(screenFor(context(), 'halloween'));
    fireEvent.press(screen.getByText('Create game'));
    expect(createGame).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith('/selectCategory');
  });

  test('an owner can start a game with a pack category', () => {
    render(screenFor(context({ isPurchased: () => true }), 'halloween'));
    fireEvent.press(screen.getByText('Create game'));
    expect(createGame).toHaveBeenCalledTimes(1);
  });
});
