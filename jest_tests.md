# Who Is Lying — Automated Test Documentation

## Overview

The automated test suite covers the entire business logic layer of the application through three context files — `GameContext` (game state and rules), `HistoryContext` (player persistence and match recording), and `PurchaseContext` (in-app purchase state and persistence, only present on branches with the store feature). Every function exposed by each context has dedicated tests that validate its behaviour in isolation.

**Test files:** `__tests__/GameContext.test.tsx`, `__tests__/HistoryContext.test.tsx`, `__tests__/PurchaseContext.test.tsx`, `__tests__/characterAccess.test.ts`, `__tests__/storeScreens.test.tsx`, `__tests__/purchaseWithRealLibrary.test.tsx`
**Framework:** Jest 29 + React Native Testing Library
**Execution:** `npm test`

Note: `GameContext.test.tsx` does not yet cover the `setGameMode`, `setTimedRound`, or `setRoundDuration` setters added for the Game Modes / Timed Rounds features — see `test_plans.md`'s Future Automation Targets.

---

## Test Results

```
Test Suites: 6 passed, 6 total
Tests:       150 passed, 150 total
Snapshots:   0 total
Pass rate:   100%
```

(80 passed, 80 total across 2 suites on `main`, which does not have the store yet.)

---

## Why We Test the Context Layer

### GameContext

The `GameContext` is the most critical file in the application. It drives:

- Which player is the impostor and how many there are
- How many rounds exist and what questions are assigned
- How votes are recorded and who they target
- How all scoring branches resolve
- Whether previous match rankings are captured for the end-game animation
- Whether the app can resume from the correct screen after being backgrounded

A bug here affects every screen simultaneously. Testing this layer in isolation means we catch logic errors in milliseconds, without launching a device or navigating the UI.

### HistoryContext

The `HistoryContext` manages all player persistence and match recording. It drives:

- Auto-saving new players after each game and enforcing the 30-player cap
- Selecting which saved players to evict when the cap is reached (fewest matches, oldest first)
- Updating per-player stats after every match (score, wins, impostor detection, vote accuracy)
- Recording a rolling 20-match history with per-player results

A bug here produces no crash — just silently wrong data in the saved-players list, player stats screen, and match history screen. Automated tests catch these regressions instantly.

### PurchaseContext

The `PurchaseContext` bridges React state to the native In-App Purchase APIs (StoreKit / Google Play Billing). It drives:

- Which packs are treated as owned (free packs always; paid packs only after purchase or restore)
- Whether a purchase persists to AsyncStorage so ownership survives app restarts
- Whether `finishTransaction` is called for every successful purchase — skipping it leaves Android retrying a pending purchase forever
- Whether user-cancelled purchases fail silently instead of showing an error

A bug here either locks out a paying user or, worse, leaves Android stuck retrying a phantom purchase on every launch. Tests mock `expo-iap` entirely so purchase/restore/error flows run in plain Node with no device or real money.

---

## Mock Strategy

### GameContext mocks

| Module | Why mocked |
|---|---|
| `@react-native-async-storage/async-storage` | The context reads/writes on every state change. Mocked to resolve instantly with `null` (no saved game). |
| `expo-file-system` | The context cleans up orphaned audio files on launch. Mocked to return an empty directory. |
| `@/utils/gameTranslations` | `setGameWord` calls `getRandomWordIndex` to pick a word. Mocked to always return `{ index: 0, word: 'word1' }` so word-dependent tests are deterministic. |
| `@/data/categories.json` | Static data; mocked to a minimal two-category fixture with all required question pools. |
| `react-native-uuid` (global) | Mocked in `jest-setup.js` to return a fixed UUID string. |

`Math.random` is mocked with `jest.spyOn` inside individual `beforeEach` blocks only for tests where shuffling must be deterministic (impostor selection, round assignment). It is restored after each test.

### HistoryContext mocks

| Module | Why mocked |
|---|---|
| `@react-native-async-storage/async-storage` | The context reads and writes on every state change. Mocked to resolve instantly with `null` by default. |

A `seedStorage` helper overrides `AsyncStorage.getItem` per-test to return pre-built `SavedPlayer[]` and `MatchRecord[]` fixtures, allowing tests to start with any desired history state without touching the file system.

### PurchaseContext mocks

| Module | Why mocked |
|---|---|
| `expo-modules-core` | Forces the `IAP_AVAILABLE` gate to true so the real (`useIAP`-backed) provider runs in tests, instead of falling back to the Expo-Go defaults. |
| `expo-iap` | `useIAP` is mocked to return controllable `connected` / `products` / `availablePurchases` state and capture the `onPurchaseSuccess` / `onPurchaseError` callbacks the provider registers, so tests can simulate the store calling back. |
| `@react-native-async-storage/async-storage` | Same rationale as the other contexts — instant, deterministic reads/writes. |

Rule of thumb (from the file header): simulate what the store would call back to us, then assert how the context reacts — not how `expo-iap` itself behaves.

---

## Test Suite Breakdown — GameContext

### Suite 1 — Initial State (2 tests)

Validates the exact shape of a fresh `GameContext` before any action is taken. This is effectively a contract test: if a new field is added to `INITIAL_GAME` without a corresponding update here, the test fails and the oversight is caught immediately.

```
✓ should initialise with the correct default game state
✓ should set isHydrated to true after AsyncStorage resolves
```

**Why `isHydrated` matters:** Screens guard their resume logic behind `isHydrated`. If this flag never becomes `true`, the app will never auto-navigate to a saved session. Testing it explicitly confirms that the async hydration `useEffect` resolves correctly under test conditions.

---

### Suite 2 — Game Configuration (5 tests)

Tests the three config setters (`setNumberOfImpostors`, `setSetsOfQuestions`, `setRandomImpostors`) and verifies that changing one setting does not corrupt another.

```
✓ setNumberOfImpostors — should update config.numberOfImpostors
✓ setNumberOfImpostors — should not affect other config fields
✓ setSetsOfQuestions — should update config.setsOfQuestions
✓ setRandomImpostors — should update config.randomImpostors to true
✓ setRandomImpostors — should toggle back to false
```

---

### Suite 3 — Word Management (6 tests)

Covers the two word-related functions and their derived query.

```
✓ getRandomWord — should return a word that belongs to the given category
✓ getRandomWord — should return words from different categories independently
✓ getRandomWord — should return empty string for unknown category
✓ setGameWord — should update category, word and wordIndex in game state
✓ getCurrentWord — should return the word at the stored wordIndex for the stored category
✓ getCurrentWord — should return empty string when no category is set
```

`getRandomWord` is a pure query (no side effects). `setGameWord` is a command that writes `category`, `word`, and `wordIndex` to state. Testing them separately makes it clear which is broken when a word-related bug appears.

---

### Suite 4 — Round Navigation (3 tests)

```
✓ nextRound — should increment currentRound by 1 each call
✓ previousRound — should decrement currentRound by 1
✓ showWordToNextPlayer — should increment showingWordToPlayer each call
```

These look trivial but `currentRound` gates `getCurrentQuestion`, `getRoundAudio`, and `saveRecordingToRound`. An off-by-one error here means players see the wrong question or the wrong audio.

---

### Suite 5 — Player Management (3 tests)

```
✓ updatePlayers — should replace the players array
✓ getSortedPlayers — should return players sorted by score descending
✓ getSortedPlayers — should break ties by player id (ascending)
```

`getSortedPlayers` feeds the end-game ranking screen. The tie-break test is important because a non-deterministic tie-break would cause ranking cards to jump order between renders.

---

### Suite 6 — createGame (7 tests)

```
✓ should set players and create rounds
✓ should create (players × setsOfQuestions) rounds with default config
✓ should create (players × 3) rounds when setsOfQuestions is 3
✓ should choose lyingPlayers from the player list
✓ should reset round counter and votes when a new game starts
✓ edge case — empty player list produces no rounds and no impostors
✓ edge case — single player creates setsOfQuestions rounds
```

`createGame` is the most complex setup function. It builds the entire `rounds` array with exposure-distributed questions and selects impostors. The formula `rounds.length = players × setsOfQuestions` is tested explicitly for both the default (2 sets) and configured (3 sets) cases.

---

### Suite 7 — Impostor Identification (3 tests)

```
✓ checkIfPlayerIsLiar — should return true for a lying player
✓ checkIfPlayerIsLiar — should return false for a civilian
✓ getLyingPlayers — should return the same array as game.lyingPlayers
```

`checkIfPlayerIsLiar` is called by every screen that needs to branch UI between impostors and civilians (word reveal, end-game card badge, etc.). A wrong return value here would show civilians the impostor screen or vice versa — a game-breaking bug.

---

### Suite 8 — Voting (4 tests)

```
✓ addVote — should append a vote entry to the votes array
✓ addVote — should support voting for multiple players at once
✓ addVote — should accumulate multiple votes from different players
✓ setImpostorVotes — should update impostorVotes in game state
```

The voting API changed significantly: `playersVoted` is now an array to support multi-impostor voting. These tests confirm the new signature is handled correctly by `addVote` and that `setImpostorVotes` stores the impostor word guesses independently.

---

### Suite 9 — Round Questions (3 tests)

```
✓ getCurrentQuestion — should return the question for the active round
✓ getCurrentQuestion — should return empty string when no rounds exist
✓ getCurrentQuestion — should return the correct question after nextRound
```

---

### Suite 10 — Audio Recordings (4 tests)

```
✓ saveRecordingToRound — should attach an audio URI to the current round
✓ getRoundAudio — should return the audio URI for the current round
✓ getRoundAudio — should return undefined when no recording saved yet
✓ saveRecordingToRound — should only update the current round, not others
```

These test the save-and-retrieve contract as a pair. The "only update current round" test is particularly important: a bug that overwrites all rounds instead of just the active one would silently corrupt the discussion screen.

---

### Suite 11 — Screen Tracking (2 tests)

```
✓ setCurrentScreen — should update currentScreen in game state
✓ setCurrentScreen — should overwrite previous screen value
```

`currentScreen` is what enables the session-resume feature. If `setCurrentScreen` does not overwrite on each navigation, the app would always resume at the first screen it visited, not the last.

---

### Suite 12 — resolveScoreOfTheMatch (7 tests)

This is the most complex suite. It tests every branch of the scoring engine in isolation.

```
✓ civilian who correctly identifies the impostor earns 2 points
✓ civilian who votes for a non-impostor earns 0 points
✓ impostor who is never detected earns 3 points (1 impostor scenario)
✓ impostor detected by at least one player earns 0 flat bonus
✓ impostor who guesses the secret word correctly earns +3 bonus
✓ impostor who guesses the wrong word earns no bonus for word guess
✓ cumulative — scores stack correctly across two matches
```

Each test calls `createGame` first (getting a real impostor), then constructs votes accordingly, then calls `resolveScoreOfTheMatch`, then asserts on the resulting `player.score`. This approach tests the full scoring path including the state update without mocking any internal function.

The cumulative test verifies that `matchScore.totalScore` is correctly merged into `score` at the end of each match, which is required for the score count-up animation to show the correct delta.

---

### Suite 13 — Game Reset Functions (5 tests)

```
✓ createNewGame — should reset all game state including player scores
✓ resetGameWithExistingPlayers — should preserve player scores
✓ resetGameWithExistingPlayers — should increment currentMatch
✓ resetGameWithExistingPlayers — should capture previousRankings with position and score
✓ resetGameWithExistingPlayers — should clear rounds, votes, and word
```

There are two reset functions with very different semantics:

- `createNewGame`: full tournament reset — scores go to 0, `currentMatch` resets to 1.
- `resetGameWithExistingPlayers`: next match in the same tournament — scores are preserved, `currentMatch` increments, `previousRankings` is captured.

The `previousRankings` test is critical for the end-game animation: it confirms that each player's pre-match position and score are saved correctly, which is what drives the "rank change" arrows on the next match's end-game screen.

---

### Suite 14 — Context Provider Contract (2 tests)

```
✓ should expose all expected functions
✓ should expose game state and isHydrated
```

This is an API-surface smoke test. It enumerates every function the context is expected to export and asserts each one is a function. If a function is renamed or accidentally removed, this test fails immediately — without needing to run any user journey.

---

## Test Suite Breakdown — HistoryContext

### Suite 1 — Hydration (3 tests)

```
✓ starts with isHydrated = false and sets it to true after loading
✓ loads savedPlayers and matchHistory from AsyncStorage on mount
✓ starts with empty arrays when AsyncStorage has no data
```

`isHydrated` guards writes in both persistence effects — the context must not persist state before it has finished loading. Testing the false→true transition explicitly confirms the async hydration `useEffect` resolves correctly and that the flag is meaningful, not just decorative.

---

### Suite 2 — Persistence (3 tests)

```
✓ persists savedPlayers to AsyncStorage when they change
✓ persists matchHistory to AsyncStorage when a match is recorded
✓ does not write to AsyncStorage before hydration completes
```

The "no write before hydration" test is the most important of the three. Without it, a regression that drops the `if (!isHydrated) return` guard would silently overwrite valid stored data with empty arrays on every app launch.

---

### Suite 3 — getSavedPlayerByName (2 tests)

```
✓ returns the player when the name matches
✓ returns undefined when no player has the given name
```

Used in `createGame.tsx` to decide whether a typed name belongs to an existing saved profile. A wrong return here would create duplicate profiles or fail to reuse the correct player id.

---

### Suite 4 — deleteSavedPlayer (2 tests)

```
✓ removes the player with the given id and leaves others intact
✓ does nothing when the id does not exist
```

---

### Suite 5 — getAutoDeleteCandidates (4 tests)

```
✓ returns an empty array when there is enough room
✓ returns exactly the number of candidates needed to make room
✓ selects players with the fewest matchesPlayed first
✓ uses createdAt as a tie-breaker — oldest first
```

This is the eviction policy for the 30-player cap. The ordering tests verify the two-key sort (`matchesPlayed` ASC, `createdAt` ASC) directly. If either key is wrong, the user sees the wrong players listed for deletion in the conflict modal.

---

### Suite 6 — commitAutoSave (4 tests)

```
✓ creates new SavedPlayer entries with INITIAL_STATS and the provided id
✓ deletes playersToDelete before adding new ones
✓ keeps players that are not in playersToDelete
✓ does nothing if both arrays are empty
```

`commitAutoSave` is the atomic operation that replaces evicted profiles with new ones in a single state update. Testing delete-then-create atomically confirms there is no window where a player's id exists in both the old and new list.

---

### Suite 7 — updateSavedPlayerStats (3 tests)

```
✓ merges stat updates onto the targeted player
✓ does not affect other players in the list
✓ does nothing when the playerId does not exist
```

Called from `endGame.tsx` after every match. The "does not affect other players" test prevents a regression where a spread or map error would broadcast one player's stat update to all players in the list.

---

### Suite 8 — recordMatch (3 tests)

```
✓ prepends the new match to the front of matchHistory
✓ caps matchHistory at 20 entries, dropping the oldest
✓ can record multiple matches sequentially
```

The cap test starts at exactly 20 entries and adds one more, then asserts the oldest entry is gone. This is the boundary condition where the slice logic activates — testing at exactly MAX + 1 is more precise than testing with an arbitrarily large list.

---

## Test Suite Breakdown — PurchaseContext

### Suite 1 — Ownership on Mount (2 tests)

```
✓ reports free packs as owned and paid packs as locked on mount
✓ hydrates paid packs cached in AsyncStorage on mount
```

Confirms the two sources of "owned": always-free packs (`FREE_PACK_IDS`, no I/O) and previously purchased packs cached under `@purchased_packs`. A regression here either locks out a paying user on relaunch or unlocks paid content for everyone.

### Suite 2 — Store Connection (2 tests)

```
✓ fetches product details once the store connection is up
✓ builds a SKU → displayPrice map when the store returns products
```

### Suite 3 — Purchase Flow (4 tests)

```
✓ purchasePack issues the request with both apple and google SKU shapes
✓ purchasePack stays silent when the user cancels the native sheet
✓ purchasePack rethrows non-cancel errors so callers can show feedback
✓ on purchase success: marks pack owned, persists it, finishes the transaction
```

The cancel-vs-rethrow split is the core contract `app/store.tsx` depends on: a cancelled purchase must not surface an error alert, while every other failure must, so the caller can show "Purchase failed — please try again."

### Suite 4 — Purchase Error Logging (2 tests)

```
✓ cancel errors from the native callback are not logged
✓ real failures from the native callback ARE logged for debugging
```

### Suite 5 — Restore (6 tests)

```
✓ connecting to the store unlocks packs bought on another install
✓ restorePurchases() delegates to the native restore implementation
✓ restore result is 'restored' when the store has a paid purchase
✓ restore result is 'none' when the store has nothing
✓ restore result is 'pending' when the only purchase is unpaid
✓ restore result fails when the store cannot be reached
```

### Suite 6 — Transaction Finalization (1 test)

```
✓ finishes the transaction even for SKUs we no longer recognise
```

Belt-and-suspenders protection: `finishTransaction` must be called even for a product ID no longer present in `PACKS`, or Android leaves the purchase stuck "pending" forever on every future launch.

### Suite 7 — Delayed Payments (2 tests)

A purchase reported as `pending` has not been paid. It must stay locked, must not be finished, and must unlock when the store later reports it as `purchased`.

### Suite 8 — Unacknowledged Purchases (3 tests)

Google refunds purchases that are not acknowledged within 3 days. A purchase found unacknowledged on launch is finished, and a failed attempt is retried by restore.

### Suite 9 — Relocking

Refunded packs are relocked, but on Android an empty purchase list also means "the query failed". A pack must be missing on two launches at least an hour apart, with the store answering product requests. These tests pin that outages, failed requests, a healthy launch in between and a successful restore all keep the pack unlocked.

### Suite 10 — Buying and Returning to the App

Buying reconnects first when the store was unreachable at launch. Returning to the app picks up delayed payments that were approved or declined meanwhile.

### Suite 11 — Edge Cases (2 tests)

```
✓ buying a pack the store says is already owned unlocks it
✓ a purchase that lands before the cache is read does not wipe other packs
```

---

## Running the Tests

```bash
# Run the full suite once
npm test

# Run in watch mode (re-runs on file save)
npm run test:watch

# Generate a coverage report
npm run test:coverage

# CI mode (no watch, with coverage, pass with no tests)
npm run test:ci
```

Coverage thresholds are enforced in `jest` config at 70% globally across branches, functions, lines, and statements.

---

## Test Infrastructure

### jest-setup.js

Global setup file registered via `setupFilesAfterFramework`:

- Extends `expect` with `@testing-library/jest-native` matchers.
- Mocks `react-native-uuid` globally (`v4` returns a fixed string).
- Sets a 10-second global timeout.

### jest configuration (package.json)

- **Preset**: `jest-expo` (handles React Native transforms and module resolution)
- **Test match**: `**/__tests__/**/*.(ts|tsx)` and `**/*.test.(ts|tsx)`
- **Transform ignore patterns**: allows `react-native`, `expo`, and related packages to be transformed
- **Module name mapping**: `@/` resolves to `<rootDir>/` (matching `tsconfig.json` path alias)
