# Game mode cards

The problem, three directions, and one recommendation. Screen: `app/selectGameMode.tsx`.
Pictures of today's cards are in [screens/](screens/), mockups are in [mockups/](mockups/).

**Decided 2026-12-31: direction A, without the faded edge.** The owner did not like the
fade on the left of the images. Each image is now scaled until its whole drawing fits, so its
own outline shows and only the top or bottom touches the card edge:
[Classic](mockups/a-stack-nofade-classic-en.png), [Party](mockups/a-stack-nofade-party-pt.png),
[Chaos](mockups/a-stack-nofade-chaos-en.png). Built in `app/selectGameMode.tsx`,
`components/gameModeCard` and `data/gameModes.ts`.

Checked 2026-12-31 on the Pixel 9 emulator (Expo Go, Portuguese), and at 360 x 640 with text at
130%: [the built screen](mockups/a-stack-built-android.png). Continue is still the app's normal
button, not the full-width one in the mockup.

**Recommendation: direction A, "the stack".** Every mode is on screen at once, the chosen
one opens to show its rules, and a fixed Continue button moves on. It is the only one of the
three that keeps working on a small phone, with long German text, and with large system text.

## Why today's cards do not work

Seen on screen ([Pixel 9](screens/04-mode-top-pixel9-en.png),
[small phone, Portuguese](screens/04-mode-top-small-pt.png),
[small phone, large text](screens/04-mode-top-small-font130-pt.png)):

1. **Text, art and labels share the same space.** The text column is 70% of the card and the
   art is 50%, so they always overlap by 20% (`cardContent` line 269 and `imageContainer`
   line 339). On a small phone in Portuguese the end of "Ideal para grupos grandes" is gone.
   With large system text the tags also sit on top of the description.
2. **The most useful facts are the hardest to read.** Impostors, questions and time are 9-point
   text, drawn over the busiest part of the art. The time label is white on orange, 1.9 to 1
   (the minimum for small text is 4.5 to 1). All text on the Classic card has the same problem.
3. **You cannot compare modes.** A card is 200 units tall, so about 2.3 of 5 modes fit on a
   Pixel 9 and 2.5 on a tablet. Mimic and Custom are hidden and nothing says they exist.
4. **The card does not say who can play.** Party needs 5 players (3 impostors, and the limit is
   players minus 2). A group of 4 only finds out two screens later, in a "Too many impostors"
   window. Party is also the first card, so it is the one new players are most likely to tap.
5. **The art does not explain the mode.** All five pictures are "a hand, a cloud of things, a
   phone". They are attractive but tell you nothing about the rules, and Party looks like Halloween.
6. **The tags repeat or say nothing.** "Random" appears twice on Chaos. "Social" is true of every mode.
7. **"2 rounds" is misleading.** The game then shows "Round 1 of 8". The number on the card is
   questions per player.
8. **No selected state.** A tap leaves the screen at once, so a mistaken tap costs a trip back.
   The next screen (categories) works differently: tap to select, then a button.

From the code: `cardTitle` uses `moderateScale(fontSize.xxl)`, but `fontSize.xxl` is already
scaled, so the title is scaled twice (line 353). That is part of why "Personalizado" breaks.

## The three directions

| | A. Stack | B. Posters | C. Grid + details |
|---|---|---|---|
| Idea | Five coloured rows. The chosen one opens | One large poster per page, swipe sideways | Five tiles, one shared details box |
| Modes visible on a Pixel 9 | 5 of 5 | 1, plus the edge of the next | 5 of 5 |
| Easy to compare | Yes, group size on every row | No, from memory | Only names and art |
| Small phone (360x640) | Works, list scrolls | Works, but the art becomes small | Does not fit without scrolling between tile and details |
| Long names and texts | Best, full-width rows | Good | Weak, a tile is about 160 dp wide |
| Art needed | Current files are enough | New, at least 1080 px wide (today 409) | Current files are enough |
| Party feeling | Good | Best | Fair |
| Effort | M | M, plus new art | M |

### A. Stack (recommended)

- [Classic selected, English](mockups/a-stack-pixel9-en.png)
- [Party selected, Portuguese](mockups/a-stack-pixel9-pt.png)
- [Small phone, Portuguese](mockups/a-stack-small-pt.png)
- [Tablet](mockups/a-stack-tablet-en.png)

### B. Posters

- [English](mockups/b-poster-pixel9-en.png), [Portuguese](mockups/b-poster-pixel9-pt.png)

The most exciting to look at. Choose it only if showing off the art matters more than
comparing modes: reaching Custom takes four swipes. The current art is enlarged about twice here.

### C. Grid with details

- [English](mockups/c-grid-pixel9-en.png), [Portuguese](mockups/c-grid-pixel9-pt.png)

Close to the category screen, so it is familiar. The text you need is far from the tile you
tapped, and a name such as "Benutzerdefiniert" does not fit a tile.

## Why A

- The person holding the phone usually knows two things: how many people are here, and whether
  they have played before. A answers both without a tap ("5+ players", "Good first game").
- It costs no extra tap in the common case. Classic (later: the last mode played) is already
  selected, so it is one tap on Continue. Choosing another mode takes two taps instead of one.
  That is the price of being able to read the rules first.
- It matches the category screen: tap to select, then a button.
- Rows grow with their text. Nothing has a fixed height, so a new language cannot break it.

## Text length test (direction A)

Longest English description: 52 characters. Test text: 72 characters, **38% longer**.
The German is test text only, not a translation to ship.

| Test | Result |
|---|---|
| [Pixel 9, long text](mockups/a-stack-pixel9-long.png) | Fits, 3 lines, nothing cut, all 5 modes still visible |
| [Small phone, long text](mockups/a-stack-small-long.png) | Fits, 3 lines, the list scrolls |
| [Small phone, 17-letter mode name](mockups/a-stack-small-longname.png) | Fits after shrinking the name to 77%. The first version ran under the art |
| [Small phone, long text, system text at 130%](mockups/a-stack-small-long-font130.png) | Fits, 5 lines. The open card fills the screen, so it must scroll into view |

These are drawings, not the app. Repeat the tests on a device after building it.

## How to build A

Sizes in dp. Do not pass text through `moderateScale` twice.

| Part | Value |
|---|---|
| List | 16 side padding, 8 between rows, maximum width 600 centred (tablets) |
| Closed row | minimum height 64, corner radius 16. Name, then "5+ players" |
| Open card | height from its content. Text on the left, art in the right third, never overlapping |
| Mode name | Sigmar, no `fontWeight` (a weight makes Android drop the font). 20 closed, 26 open, `numberOfLines={1}`, `adjustsFontSizeToFit`, `minimumFontScale={0.7}` |
| Description | Raleway Medium 16, line height 22, no `numberOfLines` |
| Facts | Raleway SemiBold 14, line height 20, icon 18, one per line, 6 apart |
| Art edge | No fade (owner's decision). `left` and `right` in `data/gameModes.ts` mark the drawing inside each file |
| Selected | 3 white outline, white 28 circle with a dark check, and the card is open. Three signs, so it does not depend on colour |
| Button | Fixed at the bottom, full width, height 56, "Continue" |
| Motion | Open and close in 200 ms, light vibration on select, skip the motion when the phone asks for less |
| Screen readers | `accessibilityRole="radio"`, `accessibilityState={{ selected }}` |

Behaviour:

1. Select Classic on the first visit, the last mode played after that.
2. A tap only selects. Copy the mode's settings into the game on Continue, not on tap.
3. Scroll the open card fully into view. The title scrolls with the list, the button does not.
4. Add a back arrow to the home screen. Today Android's Back button closes the app here.

Measured text contrast on each card (4.5 is the minimum):

| Card | Text | Ratio |
|---|---|---|
| Classic `#FFAC4B` | `#1E1E1E` (not white) | 8.9 |
| Party `#6D28D9` | white | 7.1 |
| Chaos `#991B1B` | white | 8.3 |
| Mimic `#065F46` | white | 7.7 |
| Custom `#1F2937` | white | 14.7 |

### Facts to show

| Mode | Players | Impostors | Questions | Time |
|---|---|---|---|---|
| Classic | 3+ | 1 impostor | 2 questions each | No time limit |
| Party | 5+ | 3 impostors | 1 question each | 5 s to answer |
| Chaos | 4+ | Secret number of impostors | 1 question each | 10 s to answer |
| Mimic | 3+ | 1 impostor | 2 questions each | No time limit |
| Custom | 3+ | You choose every setting | | |

Chaos says 4+ because the game picks between 1 and players minus 2 impostors
(`context/GameContext.tsx` line 455). With 3 players it is always 1, so nothing is random.
Work the minimum out from the settings rather than typing it, so it cannot go out of date.

New texts: "{{count}}+ players" / "{{count}}+ jogadores", "Secret number of impostors" /
"Número secreto de impostores", "1 question each" / "1 pergunta para cada", "2 questions each" /
"2 perguntas para cada", "No time limit" / "Sem limite de tempo", "Good first game" /
"Ideal para começar". Remove the tags.

Optional: the Classic description repeats its own facts. This one teaches the game instead:
"Everyone knows the secret word except one. Find who is bluffing." / "Todos sabem a palavra
secreta, menos um. Descubra quem está blefando."

## New illustrations (optional, not generated)

A works with today's files. Two things would improve it: Party should stop looking like
Halloween (Halloween is also a pack for sale), and each picture should show its rule.

Common part for every prompt:

> Detailed ink-outlined cartoon illustration, bold dark outlines, soft cel shading, slightly
> retro sticker look, warm orange as an accent colour. Portrait, 2:3, 1024x1536 px. One clear
> subject filling the middle 60% of the height, readable at 96x64 px. Left 20% of the picture
> empty. Nothing important in the top right corner. Transparent background. No text, no letters,
> no logos, no brands, no real people, no recognisable products.

| Mode | Subject |
|---|---|
| Classic | Four identical smiling masks in a row held by hands, one mask slightly tilted with a raised eyebrow |
| Party | A crowd of raised hands with confetti and party horns, three of the hands wearing the same black glove. No Halloween items |
| Chaos | A shaken box bursting open, masks and question marks flying in every direction, impossible to count |
| Mimic | Two white-gloved hands pressing on an invisible wall, a striped sleeve, motion lines |
| Custom | A hand turning one large dial on a panel with sliders and switches |

Check each result at 96 px wide next to the others before using it. For direction B, ask for
2160x2880 px with the lower 35% empty.
