# Art to complete

What art the game has, what is missing and what to redo. To be done after the
design round (`docs/design/`), which decides the style and the card shapes.
Checked against the code and build 26 on 2026-12-31.

## 1. Fix first: the app icon on the phone

Build 26 still shows Expo's placeholder (a grey grid on white) as the game's icon
on the phone. Fixed in the project on 2026-12-31 for the next build:
`adaptive-icon.png` is now the orange question mark on dark grey (`#393939`), inside
the area that every phone shows. Not seen on a phone yet.

- A better icon may replace it. **Direction from the owner (2026-12-31):** one logo for the
  phone icon and the home screen, based on the question mark, without a long nose.
  Options 23 to 28 follow it (`docs/design/icons/icon-options-5.png`) and wait for a
  choice. Earlier ideas are in the other `icon-options*.png` files.
- `references.html` in the same folder shows 21 real icons, loaded from the App Store.
- What the well-known icons share: one large subject that fills the square, eyes that
  do the work, a bright background and light shading. Similar games mostly use dark
  spies in hoods or hats, so a bright, funny face stands out.
- The chosen icon also has to replace `icon.png`, `splash-icon.png` and the icon on
  the Google Play page.
- `icon.png` has a light border around a rounded square, and is 512x512. An iPhone
  would show that border, so the iOS icon must be 1024x1024 and fill the square.
- `favicon.png` is a placeholder too, but it only matters for a web version.

## 2. Characters

| Theme | Characters now | Missing |
|---|---|---|
| Male | 9 | Nothing needed |
| Female | 8 | Nothing needed |
| Halloween | 12 | Nothing needed |
| Music | 2 (`rock`, `eighties`) | Too few to feel like a theme. Suggested: 4 more |
| Countries | None | The pack only lists the free male and female characters. Suggested: 6 to 8 |
| Professions | None | Same as Countries. Suggested: 6 to 8 |

Buyers of Countries and Professions get a category but no new characters, while
Halloween buyers get 12, at the same price.

Ideas, to be decided by the owner:

- **Professions:** doctor, chef, firefighter, teacher, astronaut, builder, judge,
  farmer.
- **Countries:** travellers rather than national costumes, which easily become
  stereotypes: backpacker, pilot, tour guide, photographer, explorer, sailor.
- **Music:** DJ, singer, drummer, violinist.

New themes also need code: `CharacterTheme` and `characters` in
`data/imagesData.ts`, the image map in `components/character/index.tsx`,
`characterThemes` in `data/packs.ts`, the filter name in every language, and the
locked state in the character picker.

## 3. Category and pack images

All 8 categories have an image, and the 3 paid packs reuse their category image in
the store. The problem is consistency:

- Two styles are mixed. Characters and food have flat colours and thick outlines.
  Animals, music, films and sports are darker, more detailed and hard to read when
  small.
- `animalCategory2.png`, `foodCategory2.png` and `halloweenCategory2.png` are not
  used anywhere, but match the characters' style better. Compare them before making
  new ones.
- The animals image shows a toy box and a lion statue more than animals.

## 4. Game mode images

Five images (`*GameModeBg.png`). The owner is not satisfied with these cards. New
images depend on the direction chosen in `docs/design/game-mode-cards.md`.

## 5. Check before the public release: other people's brands

These look like protected designs, which is risky in a paid app:

- `moviesCategory.png`: an award statuette, a blue police box and a throne made of
  swords, all recognisable from real awards and series.
- `gabs.png`: a shirt with what looks like a football club crest.

Replace them with invented objects, and leave brands, clubs, films and real people
out of every new image.

## 6. Rules for new images

- **Characters:** square, 1024x1024, transparent, waist up, holding a phone, thick
  dark outline, flat colours, facing the same way as the current ones.
- **Categories and packs:** 2:3 portrait, transparent, at most 6 to 8 large objects,
  readable at the size of a card.
- **File size:** images take 37 MB, and 29 MB of that is 15 files of more than 1 MB.
  Export at the size really shown before adding more.
- Keep the prompt used for each image next to its name, so more can be made in the
  same style.
