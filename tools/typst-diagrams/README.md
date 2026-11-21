# Typst diagrams

`prelude.typ` is prepended to each MDR Typst diagram. Changes to shared imports,
font selection, page margins, and other defaults belong there.

When a diagram is built, the compiler downloads CeTZ 0.3.4, oxifmt 0.2.1, and
New Computer Modern Math if they are absent from `.cache/`. Sources, versions,
and SHA-256 hashes are fixed in `assets.json`; cached files are verified before
use. A first build or a build after deleting the cache requires network access.
Subsequent builds work offline while the cache remains available. If a download
fails or its hash differs, the build reports an error rather than silently using
a different version.

The package archives contain their licenses. The font license is included as
`LICENSE-NewComputerModern.txt`. The font covers mathematical and Latin
characters, not general Japanese text.

The cache is not published. Readers receive optimized SVG, not the compiler,
the packages, or the font.
