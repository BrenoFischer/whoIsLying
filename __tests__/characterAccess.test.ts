import { characters } from '@/data/imagesData';
import { Player } from '@/types/Player';
import {
  isCharacterUnlocked,
  replaceLockedCharacters,
} from '@/utils/characterAccess';

const ownsNothing = (packId: string) => packId === 'base';
const ownsHalloween = (packId: string) =>
  packId === 'base' || packId === 'halloween';

const player = (id: string, character: string): Player => ({
  id,
  name: id,
  theme: characters.find(c => c.name === character)!.theme,
  character,
  score: 0,
  matchScore: { scoreEvents: [], totalScore: 0 },
});

describe('isCharacterUnlocked', () => {
  test('without the pack, exactly the Halloween characters are locked', () => {
    const locked = characters.filter(c => !isCharacterUnlocked(c, ownsNothing));
    expect(locked).toEqual(characters.filter(c => c.theme === 'halloween'));
    expect(locked.length).toBeGreaterThan(0);
  });

  test('owning the pack unlocks every character', () => {
    expect(characters.every(c => isCharacterUnlocked(c, ownsHalloween))).toBe(
      true
    );
  });

  test('there are enough free characters for a full 10-player game', () => {
    expect(
      characters.filter(c => isCharacterUnlocked(c, ownsNothing)).length
    ).toBeGreaterThanOrEqual(10);
  });
});

describe('replaceLockedCharacters', () => {
  test('returns the same array when nobody uses a locked character', () => {
    const players = [player('a', 'breno'), player('b', 'paola')];
    expect(replaceLockedCharacters(players, ownsNothing)).toBe(players);
  });

  test('keeps pack characters for someone who owns the pack', () => {
    const players = [player('a', 'ghost'), player('b', 'witch')];
    expect(replaceLockedCharacters(players, ownsHalloween)).toBe(players);
  });

  test('swaps locked characters for unused free ones and leaves the rest alone', () => {
    const players = [
      player('a', 'ghost'),
      player('b', 'breno'),
      player('c', 'witch'),
    ];
    const result = replaceLockedCharacters(players, ownsNothing);

    expect(result[1]).toBe(players[1]);
    expect(new Set(result.map(p => p.character)).size).toBe(3);
    result.forEach(p => {
      const character = characters.find(c => c.name === p.character)!;
      expect(isCharacterUnlocked(character, ownsNothing)).toBe(true);
      expect(p.theme).toBe(character.theme);
    });
  });

  test('gives ten players on locked characters ten different free ones', () => {
    const players = characters
      .filter(c => c.theme === 'halloween')
      .slice(0, 10)
      .map((c, i) => player(String(i), c.name));
    const result = replaceLockedCharacters(players, ownsNothing);
    expect(new Set(result.map(p => p.character)).size).toBe(10);
  });
});
