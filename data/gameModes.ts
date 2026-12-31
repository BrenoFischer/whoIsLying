import { colors } from '@/styles/colors';

export interface ModeConfig {
  numberOfImpostors: number;
  randomImpostors: boolean;
  setsOfQuestions: number;
  timedRound?: boolean;
  roundDuration?: number;
}

export interface ModeArt {
  source: number;
  width: number;
  height: number;
  // Left and right edge of the drawing inside the file. The art is scaled so this
  // part fits the card, which keeps its real outline visible instead of a cut edge.
  left: number;
  right: number;
  // Height (0 to 1) to centre on when the card is closed and only a strip shows.
  focusY: number;
}

export interface GameMode {
  id: string;
  titleKey: string;
  descriptionKey: string;
  color: string;
  textColor: string;
  // null = the players choose every setting themselves
  config: ModeConfig | null;
  art: ModeArt;
  goodFirstGame?: boolean;
}

// In the order shown on screen. The first one is selected on the first visit.
export const GAME_MODES: GameMode[] = [
  {
    id: 'classic',
    titleKey: 'Classic',
    descriptionKey: 'classicModeDescription',
    color: colors.orange[200],
    textColor: colors.black[100],
    config: {
      numberOfImpostors: 1,
      randomImpostors: false,
      setsOfQuestions: 2,
      timedRound: false,
    },
    art: {
      source: require('@/assets/images/classicGameModeBg.png'),
      width: 409,
      height: 610,
      left: 21,
      right: 409,
      focusY: 0.34,
    },
    goodFirstGame: true,
  },
  {
    id: 'party',
    titleKey: 'Party',
    descriptionKey: 'partyModeDescription',
    color: '#6D28D9',
    textColor: colors.white[100],
    config: {
      numberOfImpostors: 3,
      randomImpostors: false,
      setsOfQuestions: 1,
      timedRound: true,
      roundDuration: 5,
    },
    art: {
      source: require('@/assets/images/partyGameModeBg.png'),
      width: 408,
      height: 612,
      left: 3,
      right: 404,
      focusY: 0.46,
    },
  },
  {
    id: 'chaos',
    titleKey: 'Chaos',
    descriptionKey: 'chaosModeDescription',
    color: '#991B1B',
    textColor: colors.white[100],
    config: {
      numberOfImpostors: 1,
      randomImpostors: true,
      setsOfQuestions: 1,
      timedRound: true,
      roundDuration: 10,
    },
    art: {
      source: require('@/assets/images/chaosGameModeBg.png'),
      width: 409,
      height: 610,
      left: 51,
      right: 348,
      focusY: 0.32,
    },
  },
  {
    id: 'mimic',
    titleKey: 'Mimic',
    descriptionKey: 'mimicModeDescription',
    color: '#065F46',
    textColor: colors.white[100],
    config: {
      numberOfImpostors: 1,
      randomImpostors: false,
      setsOfQuestions: 2,
      timedRound: false,
      roundDuration: 10,
    },
    art: {
      source: require('@/assets/images/mimicGameModeBg.png'),
      width: 409,
      height: 610,
      left: 51,
      right: 348,
      focusY: 0.34,
    },
  },
  {
    id: 'custom',
    titleKey: 'Custom',
    descriptionKey: 'customModeDescription',
    color: '#1F2937',
    textColor: colors.white[100],
    config: null,
    art: {
      source: require('@/assets/images/customGameModeBg.png'),
      width: 409,
      height: 610,
      left: 85,
      right: 360,
      focusY: 0.42,
    },
  },
];

const MIN_PLAYERS = 3;

// A match allows at most (players - 2) impostors, see createGame in GameContext.
// A random count needs at least two possible values, or it is not random.
export const getMinPlayers = (config: ModeConfig | null): number => {
  if (!config) return MIN_PLAYERS;
  const mostImpostors = config.randomImpostors ? 2 : config.numberOfImpostors;
  return Math.max(MIN_PLAYERS, mostImpostors + 2);
};
