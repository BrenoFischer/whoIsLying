# Design review

Version 0.11.0 (build 26), checked on 2026-12-31 on the Android emulator: complete matches in Classic
(English, Pixel 9) and Chaos (Portuguese, small phone), plus parts of Party with 8 players and Mimic.
Findings are ordered by impact. Effort: **S** under half a day, **M** one or two days, **L** more.

- **Seen** means it was on screen. **From the code** means it was read, not seen.
- "dp" is Android's size unit. Contrast numbers are calculated from the real colours. The minimum
  is 4.5 to 1 for normal text and 3 to 1 for large text.
- "Backlog" points to [../design-fixes.md](../design-fixes.md), where the problem was already listed.
- Rules behind the changes: [guidelines.md](guidelines.md). Mode cards: [game-mode-cards.md](game-mode-cards.md).

## Summary

| # | Screen | Change | Effort |
|---|---|---|---|
| 1 | Round | A recording over 50 seconds locks the match | S |
| 2 | Store | The Buy button is cut off or missing on small phones | M |
| 3 | Vote | The button covers the last player on small phones | S |
| 4 | All | Real font weights and four colour replacements | S |
| 5 | Secret word | Impostor and civilian cards look different from across the table | S |
| 6 | Game mode | New mode cards | M |
| 7 | Impostor reveal, word guess | The most exciting moments give no result | M |
| 8 | Players | Say "3 players minimum", let Enter add a player, shorter rows | M |
| 9 | All | Back button, one header, one window style | M |
| 10 | Home, side menu | One language button for 5 or more languages | M |
| 11 | Secret word, votes | One screen less per player, instruction always visible | M |
| 12 | Round | The question is the smallest part of the screen | S |
| 13 | All | Touch targets under 48 dp | S |
| 14 | Dialogs, buttons | Destructive and disabled buttons are the brightest | S |
| 15 | Final score | Smaller cards, reasons for points, fair ties | M |
| 16 | Several | English left in Portuguese, sentences built from pieces | S |
| 17 | Round | Microphone question without a reason | S |
| 18 | How to play | Shorter guide, scoring explained | M |
| 19 | Mimic | Says "asks" and offers a voice recording | S |
| 20 | Several | Smaller points | S |

---

## 1. A recording over 50 seconds locks the match (S)

<img src="screens/11-round-stuck-pixel9-en.png" alt="Locked round" width="220">

- **Seen, twice.** After 50 seconds the screen still says "Recording... 00:00". Continue is disabled and
  Stop does nothing. Only closing the app gets out, and the recording is lost.
- **Who:** any group with a talkative player. Easy to trigger too, because the stop icon is small and
  easily missed (see 13).
- **Why (code):** `app/round.tsx` lines 158 and 330 stop the recorder after 50 seconds, but `isRecording`
  stays true. `handleStopRecording` (line 334) then returns at once, because the recorder is already stopped.
- **Change:** in `handleStopRecording` remove the early return, call `stop()` only when the recorder is
  still running, and always save the file and set `isRecording` to false. Call it when the recorder stops
  by itself. Show the limit: "0:32 / 0:50". Make the whole bar the stop button.

## 2. The Buy button is cut off or missing on small phones (M)

<img src="screens/03-store-locked-halloween-back-small-pt.png" alt="Small phone, Portuguese" width="220"> <img src="screens/03-store-locked-halloween-back-small-font130-en.png" alt="Small phone, 130% text" width="220"> <img src="screens/03-store-locked-halloween-back-pixel9-en.png" alt="Pixel 9" width="220">

- **Seen.** On a small phone (720x1280) people cannot buy the pack properly, or not at all:

| Phone and text size | Language | Visible height of the Buy button |
|---|---|---|
| Pixel 9, normal text | English and Portuguese | 31 dp, complete |
| Pixel 9, 130% text | Portuguese | 30 dp, lower edge cut off |
| Small phone, normal text | English | 18 dp, text cut through |
| Small phone, normal text | Portuguese | 8 dp, no readable text |
| Small phone, 130% text | English and Portuguese | **0, the button is not on screen** |

- Scrolling does not help, because the card itself cuts it off. The "Owned" row sits in the same place
  and disappears too ([screenshot](screens/03-store-halloween-back-small-pt.png)).
- **Who:** every buyer with a small phone or large text. This is lost income. Longer languages make it worse.
- **Also seen:** the button is white on orange (1.9). The description is cut after 3 lines, in English too. The line
  about restoring purchases is nearly invisible. The front of a locked pack looks the same as the front of an owned one.
- **Why (code):** `app/store.tsx` line 464 fixes the card at `verticalScale(290)`, which shrinks on short phones while
  the text does not. The Buy button (lines 569-575) is the last item, so it is the first to fall out.
- **Change:** use `minHeight` and let the content set the height of the back. Test this first: the two sides of the flip card
  may need the same height. If that is hard, move Buy out of the flipping part, below the art, always visible on both sides.
  Then buying takes no flip at all. Button 48 dp high with `#1E1E1E` text. Remove `numberOfLines={3}` (line 119).
  `accountNote` (line 563): size 12, no opacity. Owned front: "Owned" with a check mark instead of the price (line 107).
- **From the code:** while the price is loading, or offline, it shows "$2.99" (line 100), which is wrong for a buyer in Brazil. Show "..." instead.

## 3. The vote button covers the last player on small phones (S)

<img src="screens/14-votes-selected-small-pt.png" alt="4 players" width="220"> <img src="screens/14-votes-eight-scrolled-small-en.png" alt="8 players, scrolled to the end" width="220">

- **Seen** at 720x1280. With 4 players the button hides part of the third row. With 8 players the last
  name stays hidden even after scrolling to the end, so you cannot read who you would vote for.
- **Who:** everyone on a small phone, on the most important screen of the game.
- **Why (code):** `app/votes.tsx` line 50 gives the list 45% of the screen height without checking what is
  left. `components/screenLayout/index.tsx` also adds more space under the button on small phones
  (32 instead of 16).
- **Measured:** the white card runs from 296 to 568 dp, the button starts at 539. So 29 dp of the list are always covered.
- **Change:** drop `listHeight` and `maxListHeight`. Give the list container `flex: 1` so it ends above the button.
  That leaves room for only 2 or 3 names, because the orange header takes 296 of 640 dp. So also make rows 56 dp
  (77 today) and, below 700 dp, put the character next to the name to save about 60 dp of header. Then 4 names fit and the rest scroll.

## 4. Real font weights and four colour replacements (S)

<img src="screens/03-store-top-pixel9-en.png" alt="Store texts" width="220"> <img src="screens/15-votesresults4-pixel9-en.png" alt="Vote results" width="220"> <img src="screens/13-discussion-pixel9-en.png" alt="Discussion" width="220">

- **Seen on almost every screen.** Backlog, section 1. It is worse than listed there:

| Where | Colours | Contrast |
|---|---|---|
| "Pass device to" player name, on all three pass screens | white on orange | 1.9 |
| Vote results: names, "Voted on" | white on orange | 1.9 |
| Final score: name, points, "Total", "New" (every card except the impostor's) | white on orange | 1.9 |
| Word guess: "voted for", instruction | white on orange | 1.9 |
| Discussion: player names | orange on white | 1.9 |
| Impostor's name on the reveal card, name in the "Pass device to" window | orange on white | 1.9 |
| Second button in every white window | orange on white | 1.9 |
| Record bar | orange on grey | 2.2 |
| Subtitles on Game mode, Store and Categories | `gray[300]` on background | 2.8 |
| Bin icon in the players list | red on background | 2.9 |
| Rank down arrow on the final score (from the code) | red on orange | 2.1 |
| Rank up arrow on the final score (from the code) | green on orange | 1.4 |

- **Who:** everyone in a bright room, and the names are what several people read at the same time.
- **The brand font is lost.** The home title asks for Sigmar plus bold and appears in the Android system
  font, because the file has no bold version. Titles in "Raleway bold" also appear in the system font.
- **Change:**
  1. Load `Raleway-Medium`, `Raleway-SemiBold` and `Raleway-Bold` as separate files in `app/_layout.tsx`.
     Only Medium is in `assets/fonts` today, the other two are part of the same free Google font.
     Replace `fontFamily: 'Raleway'` plus `fontWeight` with the right file. Never add `fontWeight` to Sigmar.
  2. Text on orange: `#1E1E1E` (8.9). Text on white: `#1E1E1E`, keep orange for shapes only.
  3. `gray[300]` as text on the background: `#C4C4C4` (6.6).
  4. Red on the background: `#FF8A8A` (5.1).
  5. `styles/colors.ts`: `black[200]` is `'191D21'` without `#`, so it is not a valid colour.

## 5. The secret card gives the impostor away (S, owner decision)

<img src="screens/10-reveal-p1-pixel9-en.png" alt="Civilian" width="220"> <img src="screens/10-reveal-p2-pixel9-en.png" alt="Impostor" width="220">

- **Seen.** Civilians get a bright white card, the impostor a dark purple one. Anyone who sees the glow of
  the phone, or one glimpse from the side, knows the role. The card stays open until "Got it!".
- **Who:** every group that sits around a table. It can end the match before it starts.
- **Change:** same white card, same border, same text size for both. Only the words differ. Keep the
  purple for the public reveal at the end. Better still: show the card only while a finger holds it, and
  hide it on release.
- **Where:** `app/showWordToAll.tsx` lines 182-190 and the styles `wordCardImpostor`,
  `wordCardInnerImpostor`, `secretWordImpostor`. Also `components/forgotWord/showWordToSinglePlayer`.

## 6. Game mode cards (M)

<img src="screens/04-mode-top-pixel9-en.png" alt="Today" width="220"> <img src="screens/04-mode-top-small-pt.png" alt="Small phone" width="220"> <img src="mockups/a-stack-pixel9-pt.png" alt="Proposed" width="220">

- **Seen.** Text runs under the art, facts are 9-point text on top of it, two modes are off screen, and
  nothing says Party needs 5 players.
- **Change:** direction A in [game-mode-cards.md](game-mode-cards.md).

## 7. The big moments give no result (M)

<img src="screens/17-reveal-pixel9-en.png" alt="Raise your hand" width="220"> <img src="screens/17-reveal-b-pixel9-en.png" alt="Impostor shown" width="220"> <img src="screens/19-word-small-pt.png" alt="Wrong guess" width="220">

- **Seen.** "The real impostor was:" is followed by an instruction to raise a hand, not by a name. The next
  screen shows a name on a white card, two thirds empty. It never says whether the group **caught** the impostor.
- **Seen.** After the word guess, a wrong guess ("Pizza de brócolis", the word was "Paelha") and a right one
  show the same screen. Players must compare the two words themselves.
- **Who:** everyone. This is the moment people play for, with the whole group looking at the phone.
- **Change:**
  - First screen title: "Impostor, show yourself!" / "Impostor, revele-se!".
  - Second screen: name in Sigmar 34, character twice as big (it uses `moderateScale(120)`), and the outcome:
    "Caught! 3 of 4 voted for them" or "Escaped! Only 1 of 4 noticed". Vibration, then the points.
  - Word guess: "Correct! +3" with a check mark, or "Wrong, no points" with a cross. Not only colour.
- **Where:** `app/revealImpostor.tsx` lines 63-101, `app/revealWord.tsx` lines 78-115.

## 8. Adding players (M)

<img src="screens/08-players-pixel9-en.png" alt="Empty" width="220"> <img src="screens/08-players-four-pixel9-en.png" alt="Four players" width="220"> <img src="screens/08-players-toomany-pixel9-en.png" alt="Too many impostors" width="220">

- **Seen.**
  - "Create game" is grey with fewer than 3 players and nothing says why (`app/createGame.tsx` line 110).
  - Pressing Enter closes the keyboard and does not add the player. With 8 people that is 8 extra taps
    (`components/newPlayerInput/index.tsx` line 77).
  - A row is 133 dp high plus an 8 dp gap, so 3 of up to 10 players are visible. The newest is first.
  - "0 pts" is shown before the first match.
  - Party with 4 players: the problem appears only after "Create game". The window itself is good, it offers a fix.
- **Change:** Enter adds the player and keeps the keyboard open. Rows 64 dp with a 48 dp character. Under
  the title: "Add 2 more players to start" and, for Party, "Party needs 5". Hide points until someone has some.
  Remove `keyboardType="ascii-capable"` (from the code: on iPhone it is a keyboard without accents, so "José" is hard to type).

## 9. Back button, header and windows (M)

<img src="screens/26-back-alert-pixel9-en.png" alt="Debug message" width="220"> <img src="screens/13-discussion-pixel9-en.png" alt="Header left" width="220">

- **Seen.**
  - Android's Back in the player windows shows a developer message, "Modal has been closed."
    (`components/modal/index.tsx` line 24, `components/playerModal/index.tsx` line 29).
  - Back on Game mode leaves the app. There is no arrow either, so the only way home is the side menu and
    "New game (resets all scores)".
  - The menu icon is on the left on Discussion and on the right everywhere else. It has a dark circle on some screens.
  - The large orange circle behind the header has a different size and position on each screen.
  - Two window styles: white with square buttons, and dark full-screen. Behind the white ones the screen either turns almost white
    ([example](screens/10-reveal-pass-pixel9-en.png)), a bright flash in a dark room, or does not change at all.
- **Change:** delete the two `Alert.alert` lines. Home to Game mode should use `router.push`, not `replace`
  (`app/index.tsx` line 122). Build one `Header` component (back, title, menu) and use it everywhere. Use the dark window style only,
  with a 60% black layer behind it. During a match, Back asks "Leave the match?".

## 10. One language button (M)

<img src="screens/01-home-pixel9-pt.png" alt="Today" width="220"> <img src="mockups/language-button-pixel9-pt.png" alt="Button" width="220"> <img src="mockups/language-sheet-pixel9-pt.png" alt="List" width="220">

- **Seen.** Two flag buttons on the home screen and two in the side menu. A third does not fit on a 360 dp phone.
- **Change:** one button with a globe and the current language in its own name, which opens a list. The same
  component in both places. Six languages fit on a [small phone](mockups/language-sheet-small-pt.png) without scrolling. Rules: guidelines, section 11.
- **From the code:** the language is limited to `'en' | 'pt'` in `translations/index.ts` lines 6 and 17, and the
  game starts in English even on a Portuguese phone (`translations/i18n.ts`). Make one list of languages that
  the type, the check and the picker all read. Then a new language is one line plus its two text files.
- **Where:** `app/index.tsx` lines 82-125, `components/sideBarMenu/index.tsx` lines 97-133.

## 11. Passing the phone (M)

<img src="screens/10-reveal-pass-pixel9-en.png" alt="Window" width="220"> <img src="screens/10-reveal-locked-pixel9-en.png" alt="Locked" width="220"> <img src="screens/10-reveal-p1-small-font130-pt.png" alt="Large text" width="220">

- **Seen.** Each player sees "Pass device to: Diego" twice, in a window and again on the screen behind it. That
  is 3 taps per player ("I'm Diego", "Tap to reveal", "Got it!"), 24 taps for 8 people, and the vote repeats the pattern.
- **Seen.** The explanation under the card is cut on a small phone in Portuguese and **missing** with 130% text.
  New players then never learn that they should hide the word.
- **Change:** remove the window. The screen itself says "Diego" in 34 point, with the locked card below:
  "Hold to see your word". Release, then "Pass to Bruno". Two actions per player. Put the explanation above the card
  or let the screen scroll (`app/showWordToAll.tsx` lines 163-167 and 231-233).

## 12. The question is hard to find (S)

<img src="screens/11-round-question-pixel9-en.png" alt="Round" width="220"> <img src="screens/11-round-question-tablet-en.png" alt="Tablet" width="220">

- **Seen.** The question is what everyone listens to, but it is smaller than the players' names (20 against 28)
  and stands alone in the lower half, far from the people it belongs to. The reaction button covers the asking player's face.
- **Change:** order: names, question, characters, record bar. Question at 26, on a card, at most 5 lines before it shrinks.
  Move the reaction button into the record row. Reading and recording are then next to each other.
- The animation before every question takes about 2 seconds. Allow a tap to skip it.
- **Where:** `app/round.tsx` lines 455-560, style `question`.

## 13. Touch targets (S)

<img src="screens/01-home-pixel9-en.png" alt="Home" width="220"> <img src="screens/08-players-four-pixel9-en.png" alt="Players" width="220"> <img src="screens/03-store-locked-top-pixel9-en.png" alt="Store" width="220">

Android asks for 48x48 dp. **Measured** on the Pixel 9 (the size that reacts to a finger, as reported by Android).
Some controls may react slightly outside this area, because `hitSlop` is not reported.

| Control | Size in dp |
|---|---|
| Back arrow on Players and Categories | 24 x 25 |
| Close button in the character picker | 26 x 27 |
| Buy | 336 x 31 |
| Restore purchases | 141 x 30 |
| "All" filter in the character picker | 37 x 31 |
| Saved players | 198 x 32 |
| Home: statistics, how to play, store | 33 x 34 |
| Language buttons on home | 55 x 34 |
| Bin (delete player) | 35 x 35 |
| Back arrow in the store | 36 x 37 |
| Add player, turn the card | 38 x 39 |

- The menu (45 x 46) and the side menu rows (308 x 46) are nearly right.
- **From the code, not measured:** stop recording is a 24 dp icon without padding (`app/round.tsx` line 516), play an answer
  is 20 dp (`app/discussion.tsx` lines 176-185). Both are used while people talk and pass the phone.
- **Who:** everyone, and mostly people with large hands or a phone lying on a table.
- **Change:** one `IconButton` component: 48x48 dp, icon 24 in the centre, required `accessibilityLabel`. Replace all of the above.
  Text buttons get `minHeight: 48`. Only 1 of the 28 files with touchable parts sets a label today, so a screen reader says nothing useful about the icons.

## 14. Destructive and disabled buttons (S)

<img src="screens/05-menu-newgame-tablet-en.png" alt="New game" width="220"> <img src="screens/08-delete-small-pt.png" alt="Delete player" width="220">

- **Seen.** "New game (resets all scores)" and "Confirm" (delete a player) are the bright orange button. Keeping
  the game is the quiet one, in orange on white (1.9 to 1). The window after the winner already does it right: "Play one more round" is the bright one.
- **Seen.** A disabled button is light grey `#E4E4E4`, the brightest area on a dark screen. A switch that is off is white and looks on.
- **Change:** in `components/button/index.tsx` add a `destructive` type (fill `#B42318` with white text, 6.6) and change
  disabled to `#4A4A4A` with `#A8A8A8` text. Say "Delete Diego" instead of "Confirm". Switch off: track
  `#6B6B6B` with the knob on the left (`components/toggleButton/index.tsx`). In the side menu's "New game" window, centre the title and picture, which sit on the left.

## 15. Final score and winner (M)

<img src="screens/20-end-final-pixel9-en.png" alt="Final score" width="220"> <img src="screens/21-endofmatches-pixel9-en.png" alt="Winner" width="220">

- **Seen.** A card is 266 dp high, so two fill the screen, and with 8 players nobody sees the ranking at once. Players with the same points get
  places 2 and 3. Nothing stays on screen to say why someone scored. The impostor is marked only by a purple card and small glasses.
- **Seen.** The winner screen is a white card with a name. "Play again" is one more window away.
- **Change:** rows of 72 dp: place, character, name, "+4", total. One line below: "Caught the impostor +2, ...".
  Equal points, equal place. Write "Impostor" as a label. Winner: confetti, name in Sigmar 34, and both choices ("Play again", "New game") on the same screen.
- **Where:** `app/endGame.tsx` lines 225-300 and 400-428, `app/endOfMatches.tsx` lines 131-166.

## 16. Portuguese and later languages (S)

- **Seen in Portuguese:** "Clássico Mode", "How to play", "Load a full group from history", "All players:", "New", "pts", and the
  title "Who is Lying" (a translation, "Quem Está Mentindo", exists and is not used in `app/index.tsx`). Partly in the backlog.
- **Seen:** "Player 1 Of 4", "Voto De Palavras". The cause is `textTransform: 'capitalize'` in 8 screens.
- **From the code:** "2 of 3 selected" (`app/votes.tsx` line 104) uses an English "of".
- **From the code:** sentences built from pieces, which cannot be translated into German or French because the word order differs:
  "With" + 2 + "votes" (`app/votesResults.tsx` lines 105-106), name + "asks" + name (`app/round.tsx` lines 457-459),
  name + "voted for:" (`app/revealWord.tsx` line 91), mode + "Mode" (`app/selectCategory.tsx` line 203, `app/createGame.tsx` line 271),
  and most of the How to play texts.
- **Change:** one full sentence with gaps per text, before the third language is added. After that it costs three times as much.

## 17. Microphone question (S)

<img src="screens/11-round-mic-permission-pixel9-en.png" alt="Permission" width="220">

- **Seen.** The first round opens with the system question "Allow whoIsLying to record audio?". Nobody has asked to record,
  and the name is the technical one. In a game about lying, that looks suspicious.
- **Change:** ask when someone first taps Record. First one line: "Record answers to play them back in the discussion. They stay on this phone."
  Check that this is true before writing it. Set the app name to "Who is Lying".
- **Where:** `app/round.tsx` lines 185-193, `app.json`.

## 18. How to play (M)

<img src="screens/02-howto1-pixel9-en.png" alt="First page" width="220"> <img src="screens/02-howto8-small-pt.png" alt="Scoring on a small phone" width="220">

- **Seen.** 8 pages, mostly text. On a small phone the impostor scoring is below the edge. The page scrolls, but the scroll bar is switched off (`components/howToPlay/index.tsx` line 350).
  "+3/5/10" is not explained.
- **Change:** 3 pages: "Everyone gets the word, except the impostor", "Ask and answer without giving it away", "Vote. The impostor can
  still win by guessing the word". Scoring on its own page, opened from the final score. Show the first 3 automatically before the first match, with Skip.

## 19. Mimic uses the words of a question game (S)

<img src="screens/11-round-mimic-pixel9-en.png" alt="Mimic round" width="220">

- **Seen.** "No words. Show what you know", and then "Gabriela **asks** Felipe" with a "Record answer" button. The small "Act it out" label is good.
- **Change:** in Mimic write "Felipe acts, everyone else guesses" (or whatever the rule is, it is not explained anywhere) and hide the record bar. `app/round.tsx` lines 455-458 and 511-545.

## 20. Smaller points (S)

- **Home:** three icons without names. The grey statistics icon does nothing and does not say why. The lower half is empty, so a "Continue" or
  "Last group" button would fit. [Screenshot](screens/01-home-pixel9-en.png)
- **Categories and store:** the "turn the card" icon looks like "refresh". Use an "i" for information.
  [Screenshot](screens/06-category-selected-pixel9-en.png)
- **Vote results:** long names break inside a word ("Maximili-an"). [Screenshot](screens/15-votesresults4-pixel9-en.png)
- **Timed round:** "Time's up!" appears twice and the layout jumps. [Screenshot](screens/11-round-expired-small-pt.png)
- **Discussion:** the player's name is repeated for each question. Group by player, so people can compare answers.
- **Ranking during a match:** same tall rows as the players list, without places. Use the compact row from 15. [Screenshot](screens/25-ranking-pixel9-en.png)
- **Match history and statistics:** `gray[300]` on background again (2.8), at size 11 and 10. [Screenshot](screens/23-history-pixel9-en.png)
- **After the vote** there are 7 screens and 9 taps before the score (vote list, most voted, raise your hand, impostor, pass the phone, word guess, secret word). Merge "Who voted on who" with "The most voted player". [Screenshot](screens/16-tally-pixel9-en.png)
- **Character picker:** the filter icons and the characters have no names. Backlog: the scroll position.
- **"Round" has three meanings:** 2 rounds (mode card), Round 1 of 8 (question), Play one more round (match). Use "question" for the first two and "match" for the third.
- **Tablet:** everything is enlarged. Limit the content to 600 dp. [Screenshot](screens/06-category-tablet-en.png)

## What works well

Keep these: the character illustrations and category art, the warm orange on dark grey, the "Too many impostors" window that offers a
fix, the locked characters in the picker (faded, with a clear lock), the guard screen in "Forgot the word?", playing answers back during the discussion, and the saved groups.
At 130% text on a Pixel 9 most screens still work.

## Backlog items confirmed on screen

Thin text (section 1), the front of a pack card still showing the price when owned, the Portuguese Halloween description cut after three lines
(**also in English** on a Pixel 9), text over art on the Party and Chaos cards, and "Clássico Mode".

## Decisions for the owner

1. **Same card for impostor and civilian** (5)? Safer, but the impostor's moment loses its colour.
2. **Mode order:** Classic first and preselected, instead of Party.
3. **Art that belongs to others.** Several pictures look like known products or brands: a football club crest on a character's shirt,
   the Olympic rings (Sports), a blue police box and an iron sword throne (Movies), a brand of amplifier (Music), an iPod-like player and an old
   Nokia-like phone (Mimic, Custom). The app is paid. Ask someone who knows the law, or redraw them.
4. **Names:** 10 or 15 characters (backlog).
5. **Language order**, and whether Spanish is for Spain or Latin America.

## Not checked

- **iPhone.** Everything here is Android. The keyboard, the bottom edge and the fonts behave differently there.
- **Real phones and real people.** Sizes were simulated on one emulator. One-handed use, brightness and a noisy room were not tested.
- **Landscape and foldables.** The game is portrait only.
- **Android's three-button navigation bar.** Only the gesture bar was used. Check that the bottom buttons stay clear of it.
- **Payment screens:** pending, failed and offline. Off limits during this review because of the running purchase test.
- **Complete matches in Party, Mimic and Custom.** Party was played to the vote, Mimic to the first round, Custom only opened.
- **Screen reader (TalkBack).** Only the labels in the code were counted.
- **Other languages.** The mode card was tested with longer text. The other screens were not, and no real translations exist yet.
- **Touch size of the controls inside a round and the discussion.** Taken from the code (13).
