# PDF export font

Noto Sans SC Regular is bundled for on-device PDF generation. It is loaded only when a reader requests a PDF, then embedded in the PDF so Chinese remains legible on other devices. Submitted JD text is not sent to a font or PDF service.

- Typeface: Noto Sans SC, Regular (400)
- Official Google Fonts stylesheet: https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400
- Official binary: https://fonts.gstatic.com/s/notosanssc/v41/k3kCo84MPvpLmixcA63oeAL7Iqp5IZJF9bmaG9_FnYw.ttf
- Upstream: https://github.com/google/fonts/tree/main/ofl/notosanssc
- Licence: SIL Open Font License 1.1, reproduced in OFL-NotoSansSC.txt
- Retrieved: 2026-11-05

The font is distributed unchanged. Its SHA-256 is recorded below.
450625c8d46ab3df97b7904ded955ec2746d17ec76740cb1e91d1ba63a0f89af  public/fonts/NotoSansSC-Regular.ttf

## December 2026 research article

The two `communication-202612-*.woff2` subsets contain the Chinese glyphs used in the article, navigation and footer. They derive from the bundled Source Han Sans SC and Source Han Serif SC files and use the family names WLONotesSans and WLONotesSerif. The original [sans](OFL-SourceHan-sans.txt) and [serif](OFL-SourceHan-serif.txt) licences apply.

## Browser interface fonts

The reader loads build-hashed WOFF2 files from `app/type/`. The original UI
typefaces are retained as sources. To rebuild the checked-in subsets offline
after substantial copy changes, run `python3 -B scripts/build-ui-fonts.py` from
the repository root with FontTools and Brotli installed. The deployed site
does not run Python or send text to a font service.

* WLOCoreSans and WLOReadingSans derive from Source Han Sans SC ([licence](OFL-SourceHan-sans.txt)).
* WLOCoreSerif and WLOReadingSerif derive from Source Han Serif SC ([licence](OFL-SourceHan-serif.txt)).
* WLOInterface, WLOText and WLOMono retain the variable axes of
  [Inter](OFL-Inter.txt), [Source Serif 4](OFL-SourceSerif4.txt) and
  [Roboto Mono](OFL-RobotoMono.txt) respectively.

The two Chinese ranges per family are disjoint. A home visit normally needs
only the core ranges. Glyphs outside the public UI text, including uncommon
characters in pasted JDs, fall back to the device's fonts. PDF generation
still uses the unmodified full Noto font above.
