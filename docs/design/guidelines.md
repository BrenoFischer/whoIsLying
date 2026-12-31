# Design rules for Who is Lying

Short rules for every new or changed screen. Contrast values were calculated from the real
colours in `styles/colors.ts`. Every link was opened during this review. Rules without a link are
recommendations made for this game, based on what was seen on screen.

## 1. Text

| Use | Size | Line height | Font |
|---|---|---|---|
| Big moment (winner, secret word) | 34 | 42 | Sigmar |
| Screen title | 28 | 34 | Raleway Bold |
| Card title, mode name, player name | 20 | 26 | Sigmar or Raleway Bold |
| Question in a round | 24-28 | 34 | Raleway Bold |
| Body, buttons, descriptions | 16 | 22 | Raleway Medium |
| Facts and labels | 14 | 20 | Raleway SemiBold |
| Smallest allowed | 12 | 16 | Raleway Bold, labels only |

- **Nothing below 12.** The game has texts of 8, 9, 10 and 11 today. Apple's minimum on a phone
  is 11 and its default is 17
  ([Apple, games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)).
- **Never use the Thin weight.** Apple advises against Thin and Light, above all for small text
  ([Apple, typography](https://developer.apple.com/design/human-interface-guidelines/typography)).
  Load Medium, SemiBold and Bold as separate files. `fontFamily` plus `fontWeight: 'bold'` with one
  custom file falls back to the Android system font.
- **Two families only**: Sigmar for personality, Raleway for reading.
- **Numbers**: Raleway draws old-style numbers that dip below the line. Use
  `fontVariant: ['lining-nums']` for scores and counts.
- **Follow the phone's text size.** Test at 130%. Never fix the height of a box that holds text.
- Scale a size once. `fontSize.*` is already scaled, so do not wrap it in `moderateScale` again.

## 2. Colour and contrast

Minimum: **4.5 to 1** for normal text, **3 to 1** for large text (24 and up, or about 18.5 and up in
bold) and for icons and control edges. Very thin letters need more
([WCAG text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html),
[WCAG icons and controls](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html),
[Android](https://developer.android.com/guide/topics/ui/accessibility/apps)).

| Text or icon | On | Ratio | Use it? |
|---|---|---|---|
| White | Background `#393939` | 11.6 | Yes |
| Orange `#FFAC4B` | Background `#393939` | 6.2 | Yes |
| `#C4C4C4` (new, second-level text) | Background `#393939` | 6.6 | Yes, instead of `gray[300]` |
| `#1E1E1E` | Orange `#FFAC4B` | 8.9 | Yes, the only text colour for orange |
| `#393939` | Orange `#FFAC4B` | 6.2 | Yes |
| White | Purple `#6D40FF` | 5.5 | Yes |
| `gray[300]` `#7C7C7C` | Background `#393939` | 2.8 | **No** |
| `gray[300]` `#7C7C7C` | White | 4.2 | Large text only. Use `#595959` (7.0) |
| White | Orange `#FFAC4B` | 1.9 | **No** |
| Orange `#FFAC4B` | White | 1.9 | **No** |
| Orange `#FFAC4B` | Peach `#F5D4C1` | 1.3 | **No** |
| Red `#FF0000` | Background `#393939` | 2.9 | **No**. Use `#FF8A8A` (5.1) |
| Red `#FF0000` | Orange `#FFAC4B` | 2.1 | **No** |
| Green `#1DB954` | Orange `#FFAC4B` | 1.4 | **No** |
| Green `#1DB954` | Background `#393939` | 4.47 | Large text and icons only |

- **One rule covers most problems: orange and white never touch as text and background.**
- Orange means "you can tap this" or "this is chosen". Do not also use it for plain headings.
- Never use colour alone for meaning. Add an icon, a word or a shape
  ([Game accessibility guidelines](https://gameaccessibilityguidelines.com/full-list/)).

## 3. Space and shape

- Steps of 4, 8, 16, 24, 32 (already in `styles/spacing.ts`). 16 at the screen sides, 8 between
  cards in a list, 24 between groups.
- Corner radius: 16 for cards, 12 for buttons, full for chips. Buttons use 4 today and cards 20,
  so they look like two different apps.
- On tablets keep content in a centred column of at most 600. Do not enlarge everything.

## 4. Touch targets

- **48x48 minimum** for everything you can tap
  ([Android](https://developer.android.com/guide/topics/ui/accessibility/apps),
  [Android core quality, Touch_Target_Size](https://developer.android.com/docs/quality-guidelines/core-app-quality)).
  Apple asks for 44x44 ([Apple, buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)).
  24x24 is the lowest limit anywhere, for mouse use
  ([WCAG](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)).
- The icon can stay at 24. Make the area around it 48 with padding, or with `hitSlop`.
- Every icon-only button needs an `accessibilityLabel` and a role
  ([React Native](https://reactnative.dev/docs/accessibility)). The app has one label today.

## 5. Buttons

- **One bright button per screen**, for the most likely action, same place on every screen: fixed
  at the bottom, full width, height 56.
- **Never make a destructive action the bright one**, even when it is the likely choice
  ([Apple, buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)).
  Deleting a player and "New game (resets all scores)" should be red outline or red text.
- Say what happens: "Delete player", not "Confirm".
- **A disabled button must look quieter than an enabled one.** Today it is light grey and the
  brightest thing on the screen. Use fill `#4A4A4A`, text `#A8A8A8`, and always say what is
  missing next to it ("Add 1 more player").
- Show a pressed state on every custom button (same Apple page).

## 6. Cards

- Text and art get separate areas. Never put text over detailed art.
- Name first, then the one fact people decide by, then the rest.
- No fixed heights. If a card has a button, the button is never the part that gets cut.
- Selected means three signs: outline, check mark, and a change in size or content.

## 7. Feedback

- Every important tap answers within 0.1 s: pressed look, plus a light vibration (`expo-haptics` is
  installed).
- Right and wrong need a word, a colour and a different vibration. Today the word guess shows the
  same screen for both.
- When something is not possible, say why where the person is looking, not two screens later.
- Ask for the microphone only when someone taps Record, with one line about why
  ([Android, permissions](https://developer.android.com/training/permissions/requesting)).
- Android's Back must do the expected thing everywhere
  ([Android core quality, Back_Button_Nav](https://developer.android.com/docs/quality-guidelines/core-app-quality)).

## 8. Motion

- 150-250 ms for small changes, 400 ms at most between screens. Save longer motion for the
  impostor reveal and the final score.
- Anything over 1 second can be skipped with a tap.
- When the phone asks for reduced motion, fade instead of slide.

## 9. One phone, many people

- **A secret must not leak from across the table.** Impostor and civilian screens need the same
  colours, layout and brightness. Only the words differ.
- **Show the secret only while the person holds the card**, and hide it on release. Other games use a
  private gesture too: one has each player swipe up to see their card
  ([Imposter: Spy Word Game](https://apps.apple.com/app/id6792732486)).
- **Say who should hold the phone** in the largest text on the screen, once.
- **Shared screens are read from 1 m away** (question, votes, results): 24 or larger for the main line.
- Put main actions in the lower half, where a thumb reaches. The top is for reading.
- Count taps per player. One extra tap in a game of 10 is 10 extra taps.
- Teach while playing. A written guide is a reference, not a requirement
  ([Apple, games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)).
  [Triple Agent!](https://apps.apple.com/app/triple-agent/id1247445624) and
  [Out of the Loop](https://apps.apple.com/app/id1299191826) are one-phone games that promise exactly
  this on their store pages, together with player count and playing time.

## 10. How much room text needs

Average growth when English is translated
([W3C, text size](https://www.w3.org/International/articles/article-text-size), using IBM's figures):

| English length | Total room to plan, compared with English | Example here |
|---|---|---|
| Up to 10 characters | 2 to 3 times | "Vote!", "Skip", "Got it!" |
| 11-20 | 1.8 to 2 times | "Select category" |
| 21-30 | 1.6 to 1.8 times | "Choose how you want to play" |
| 31-50 | 1.4 to 1.6 times | "One impostor, two sets of questions." |
| 51-70 | 1.3 to 1.4 times | Party description |
| Over 70 | 1.3 times | Word explanations |

Measured in this game, Portuguese compared with English (334 texts): the middle value is 1.0 to 1.14
times in every group, but one in ten short texts is 1.6 to 1.8 times longer or more. Portuguese
therefore does **not** prove that German will fit.

Rules:

- **Short labels are the risk, not paragraphs.** Give buttons the full width and allow 2 lines.
- German joins words, and one long word cannot wrap. The narrowest text column must fit a
  17-letter word ("Benutzerdefiniert"), or shrink it with `adjustsFontSizeToFit`, not below 70%.
- Before adding a language, test with fake text 35% longer (sentences) and twice as long (buttons),
  on a 360x640 phone, at 130% text size.
- `numberOfLines` only on names people type. Never on rules, descriptions or prices.
- **Do not build sentences from pieces.** "With" + number + "votes", "asks", and "Party" + "Mode" have a
  fixed English word order. Use one text with a gap: `t('modeTitle', { name })`.
- Do not force capitals with `textTransform: 'capitalize'`. It produces "Voto De Palavras" and
  "Player 1 Of 4", and German has its own capital rules.
- Both fonts contain every accented letter needed for Spanish, French, German, Italian and
  Portuguese (checked in the font files).
- Player names: remove `keyboardType="ascii-capable"`, which is for unaccented text.

## 11. Choosing a language

One button, one list. It works for 2 or 20 languages.

- Mockups: [button](mockups/language-button-pixel9-pt.png),
  [list](mockups/language-sheet-pixel9-pt.png), [list on a small phone](mockups/language-sheet-small-pt.png).
- **Button**: globe icon, current language in its own name, small arrow, height 48. Same component
  on the home screen and in the side menu.
- **List**: slides up from the bottom, rows at least 56 high, scrolls when it does not fit.
  Each language in its own name ("Deutsch"), with the name in the current language below ("Alemão").
  The chosen row has a fill and a check mark.
- **No flags as the main sign.** A flag is a country, not a language: Portuguese is not only Brazil and
  English is not only the USA ([W3C, flags](https://www.w3.org/International/questions/qa-link-lang)).
  Own-language names, a globe icon and a place near the top are the W3C advice
  ([W3C, language menus](https://www.w3.org/International/questions/qa-navigation-select)).
- **Start in the phone's language** when the game has it. Today it always starts in English
  (`translations/i18n.ts`, `lng: 'en'`).
- Android 13 and later can also show the game's languages in the system settings
  ([Android, app languages](https://developer.android.com/guide/topics/resources/app-languages)).

## Method

The review followed the structure of Anthropic's public
[design critique](https://raw.githubusercontent.com/anthropics/knowledge-work-plugins/main/design/skills/design-critique/SKILL.md)
and [accessibility review](https://raw.githubusercontent.com/anthropics/knowledge-work-plugins/main/design/skills/accessibility-review/SKILL.md)
skills. Google's Material 3 site could not be read by the tools used here, so it is not cited.
