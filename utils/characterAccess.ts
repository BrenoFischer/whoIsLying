import { characters, CharacterData } from '@/data/imagesData';
import { getPackForTheme } from '@/data/packs';
import { Player } from '@/types/Player';

type IsPurchased = (packId: string) => boolean;

export function isCharacterUnlocked(
  character: CharacterData,
  isPurchased: IsPurchased
): boolean {
  const pack = getPackForTheme(character.theme);
  return !pack || pack.isFree || isPurchased(pack.id);
}

// Saved games and saved players can hold a character from a pack that is no
// longer (or was never) owned. Swap those for a free one nobody is using.
// Returns the same array when nothing changes, so it is safe inside setState.
export function replaceLockedCharacters(
  players: Player[],
  isPurchased: IsPurchased
): Player[] {
  const unlocked = characters.filter(c => isCharacterUnlocked(c, isPurchased));
  const unlockedNames = new Set(unlocked.map(c => c.name));
  if (players.every(p => unlockedNames.has(p.character))) return players;

  const taken = new Set(players.map(p => p.character));
  return players.map(player => {
    if (unlockedNames.has(player.character)) return player;
    const free = unlocked.find(c => !taken.has(c.name)) ?? unlocked[0];
    taken.add(free.name);
    return { ...player, character: free.name, theme: free.theme };
  });
}
