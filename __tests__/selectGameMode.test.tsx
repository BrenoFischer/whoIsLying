/* eslint-disable react/display-name -- the components here are jest mocks */
import React from 'react';
import { BackHandler } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import SelectGameMode from '@/app/selectGameMode';
import { GameContext } from '@/context/GameContext';
import { GAME_MODES, getMinPlayers } from '@/data/gameModes';
import en from '@/translations/en.json';
import pt from '@/translations/pt.json';

const mockDispatch = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(null),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useNavigation: () => ({ dispatch: mockDispatch }),
  useFocusEffect: (effect: () => void) =>
    require('react').useEffect(effect, [effect]),
}));
jest.mock('@react-navigation/native', () => ({
  CommonActions: { reset: (state: any) => state },
}));
jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/translations', () => {
  const texts = require('@/translations/en.json');
  return {
    useTranslation: () => ({
      t: (key: string, options?: { count?: number }) =>
        (texts[key] ?? key).replace('{{count}}', String(options?.count)),
    }),
  };
});
jest.mock('@/components/sideBarMenu', () => () => null);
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

const setters = {
  setNumberOfImpostors: jest.fn(),
  setRandomImpostors: jest.fn(),
  setSetsOfQuestions: jest.fn(),
  setTimedRound: jest.fn(),
  setRoundDuration: jest.fn(),
  setCurrentScreen: jest.fn(),
  setGameMode: jest.fn(),
};

const renderScreen = (gameMode?: string) =>
  render(
    <GameContext.Provider value={{ game: { gameMode }, ...setters } as any}>
      <SelectGameMode />
    </GameContext.Provider>
  );

const isSelected = (name: string) =>
  screen.getByRole('radio', { name: new RegExp(name) }).props.accessibilityState
    .checked;

beforeEach(() => jest.clearAllMocks());

describe('game mode screen', () => {
  it('starts on Classic and shows every mode with its group size', () => {
    renderScreen();
    expect(isSelected('Classic')).toBe(true);
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByText('5+ players')).toBeTruthy();
    expect(screen.getByText('4+ players')).toBeTruthy();
    expect(
      screen.getByText('One impostor, two sets of questions.')
    ).toBeTruthy();
  });

  it('starts on the last mode played', () => {
    renderScreen('chaos');
    expect(isSelected('Chaos')).toBe(true);
    expect(isSelected('Classic')).toBe(false);
  });

  it('only opens the card on tap, and applies the mode on Continue', () => {
    renderScreen();
    fireEvent.press(screen.getByText('Party'));
    expect(isSelected('Party')).toBe(true);
    expect(screen.getByText('3 impostors')).toBeTruthy();
    expect(screen.getByText('5s to answer')).toBeTruthy();
    expect(setters.setGameMode).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();

    fireEvent.press(screen.getByText('Continue'));
    expect(setters.setGameMode).toHaveBeenCalledWith('party');
    expect(setters.setNumberOfImpostors).toHaveBeenCalledWith(3);
    expect(setters.setRandomImpostors).toHaveBeenCalledWith(false);
    expect(setters.setSetsOfQuestions).toHaveBeenCalledWith(1);
    expect(setters.setTimedRound).toHaveBeenCalledWith(true);
    expect(setters.setRoundDuration).toHaveBeenCalledWith(5);
    expect(router.push).toHaveBeenCalledWith('/selectCategory');
  });

  it('keeps the current settings for Custom and opens the settings menu', () => {
    renderScreen('custom');
    fireEvent.press(screen.getByText('Continue'));
    expect(setters.setGameMode).toHaveBeenCalledWith('custom');
    expect(setters.setNumberOfImpostors).not.toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith('/selectCategory?openConfig=true');
  });

  it('goes back to Home with the arrow and with the Android Back button', () => {
    const addListener = jest.spyOn(BackHandler, 'addEventListener');
    renderScreen();
    fireEvent.press(screen.getByLabelText('Back'));
    expect(setters.setCurrentScreen).toHaveBeenLastCalledWith('');
    expect(mockDispatch).toHaveBeenCalledTimes(1);

    const onBack = addListener.mock.calls[0][1];
    expect(onBack()).toBe(true);
    expect(mockDispatch).toHaveBeenCalledTimes(2);
  });
});

describe('minimum players', () => {
  it.each([
    ['classic', 3],
    ['party', 5],
    ['chaos', 4],
    ['mimic', 3],
    ['custom', 3],
  ])('%s needs %i', (id, players) => {
    expect(getMinPlayers(GAME_MODES.find(mode => mode.id === id)!.config)).toBe(
      players
    );
  });
});

it('has every card text in both languages', () => {
  const keys = [
    'Back',
    '{{count}}+ players',
    'Secret number of impostors',
    '1 question each',
    '{{count}} questions each',
    'No time limit',
    'You choose every setting',
    'Good first game',
    'impostor_chip',
    'impostors_chip',
    'to answer',
    ...GAME_MODES.flatMap(mode => [mode.titleKey, mode.descriptionKey]),
  ];
  for (const texts of [en, pt] as Record<string, string>[]) {
    expect(keys.filter(key => !texts[key])).toEqual([]);
  }
});
