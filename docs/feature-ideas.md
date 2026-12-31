# Feature ideas

Ideas to look at later, in the order the owner prefers. Nothing here is
started.

## 1. More languages (noted 2026-12-31)

**The idea.** Add Spanish and other languages before the voices: it is faster to
build and useful to more people.

**Decided 2026-12-31:** Spanish, French, German and Italian in the first round,
after the design round, because the new layouts must fit longer texts.

**Why these four.** All use the Latin alphabet,
so the layout stays the same. Japanese, Korean, Chinese, Hindi and Arabic need
other fonts, and Arabic also a mirrored layout, so they are better left until
there is demand.

**What we know from the code**

- Each language has 1,819 texts, about 97,000 characters in English.
- Only English and Portuguese are accepted, in `translations/i18n.ts`,
  `translations/index.ts` and `context/LanguageContext.tsx`. The home screen and
  the side menu have two fixed flag buttons, which need a language list instead.
- The game always starts in English until the player changes it. It should start in
  the phone's language when we have it.
- `scripts/translate.js` only makes Portuguese, one sentence at a time without
  context. Questions need better than that: they must sound natural and not give
  the word away.

**To do for each language**

- Translate, then have a native speaker play a match with it.
- Check that every accent exists in the fonts, and that longer texts fit. German
  and French usually need more room than English.
- Swap words, foods, films or sports that people in that language would not know.
- Translate the Google Play page and the names of the packs there.

## 2. Voices that read the questions (noted 2026-12-31)

**The idea.** An AI voice reads the question aloud, so nobody has to read it from
the screen. Themed packs and game modes can unlock their own voices, for example
a monster or a mysterious voice with the Halloween pack. The owner has a premium
ElevenLabs account that could make them.

**What we know from the code**

- All questions are fixed sentences without player names: 760 normal questions and
  200 for Mimic mode. Each voice line can be generated once and saved as an audio
  file, so the app needs no connection to ElevenLabs and no secret key inside it.
- Every new language needs its own recordings, so languages come first.
- Reading every question once is about 60,600 characters per language, or about
  121,000 for English and Portuguese, for each voice.
- A themed voice that only reads its own pack is far smaller: Halloween has 100
  normal questions and 25 for Mimic.
- `expo-audio` is already in the app, for recording answers in `app/round.tsx`.

**Things to solve**

- **App size.** One full voice in both languages is roughly 50 MB (an estimate, at
  4 seconds and 25 KB per question). Downloading voices by pack would avoid
  a much bigger app, but needs somewhere to host the files.
- **Recording.** The voice must finish before the answer is recorded.
- **Secret word.** Only questions are read aloud, never the word.
- **Settings.** A way to turn the voice off and to hear the question again.
- **Changed questions.** A new or edited question needs a new audio file.
- **Usage rights.** Confirm that the ElevenLabs plan and each chosen voice allow
  use inside a paid app.

**Decisions for later**

- Are themed voices included in their pack or sold separately?
- Does a themed voice read only its own pack, or every category?
- Is there one free voice for everyone?

**A small first step:** one normal voice and one Halloween voice, reading only the
Halloween questions in both languages, to hear whether it is fun at a table.
