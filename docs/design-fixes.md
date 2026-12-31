# Design and interface fixes

Interface problems found while testing build 26 (0.11.0) on the Pixel 9 emulator
(Android 16) on 2026-12-30. Nothing here is fixed yet. They are saved for one
design round, followed by a QA pass. None of them affects purchases.

## 1. Text too thin or too faint

**Shared cause, fix this first.** `assets/fonts/Raleway.ttf` is a variable font
whose default weight is 100 (Thin). Every style with `fontFamily: 'Raleway'` and
no `fontWeight` is drawn hairline-thin on Android. Load a static Regular (400)
file as `Raleway` in `app/_layout.tsx`, or use the `Raleway-Medium` font that is
already loaded. Then check every screen again: it may fix most of this list, and
slightly wider letters can change line breaks. Bold titles also look like the
Android system font, not Raleway, so check those too.

**Second cause.** `colors.gray[300]` (`#7c7c7c`) on the dark background
(`#393939`) has a contrast of about 2.8 to 1. The usual minimum for normal text
is 4.5 to 1.

| Where | Problem |
|---|---|
| Store: text under "Loja" | Almost invisible (thin and `gray[300]`) |
| Store: note above the Buy button | Size 8 at 40% opacity. It tells buyers they can restore purchases, so it matters most |
| Store: pack description and list, "Restaurar compras" button | Thin |
| Game Mode: "Choose how you want to play" | Almost invisible |
| Game Mode: time to answer (orange label) | Thin white text on orange |
| Game Mode: description on the Classic card | Thin white text on orange |
| Character picker title, side menu items | Thin |

## 2. Layout and wrong information

| Where | Problem | Suggested fix |
|---|---|---|
| Store: front of a pack card | Still shows the price after the pack is bought. "Adquirido" only appears on the back | Show the owned label instead of the price when `owned` (`front` in `app/store.tsx`) |
| Store: Halloween description in Portuguese | Cut off with "..." after 3 lines | Shorten the text or allow a 4th line, checking that the Buy button still fits on a small phone |
| Game Mode: Party and Chaos cards | The description runs over the illustration | Limit the text width |
| Character picker | Changing the filter keeps the old scroll position, so the first row is cut off | Scroll to the top when the filter changes |

## 3. English left in the Portuguese version

- "Clássico Mode" in the header of the category and player screens
  (`app/selectCategory.tsx`, `app/createGame.tsx`). The words also need to swap
  order: "Modo Clássico".
- Reported by the bug-fix session from reading the code, not checked on screen:
  month names, "pts" and "1 of 2" on the vote button.

## 4. Reported from reading the code, not checked on screen

- Android's Back button does nothing on full-screen pages such as saved players,
  match history and settings.
- When a locked character is swapped for a free one, the player is not told why.
- Restoring one pack while another is awaiting payment only mentions the
  restored one.

## 5. Decisions needed

- **Name length:** new players stop at 10 characters, but FR-001.2 says 15 and
  editing a name already allows 15.
- **Price when the store never loaded:** FR-014.5 asks for a "$2.99" placeholder,
  which is wrong for Brazilian players. Hiding the price would be safer.

## For the QA pass

- Check every screen in both languages, on Pixel 9 and on the Small Phon emulator.
- On the small phone, confirm the Buy button is fully visible on the back of each
  pack card, above all Halloween, which has the most content.
- Check each pack card in all three states: for sale, payment pending and owned.
