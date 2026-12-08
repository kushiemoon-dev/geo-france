# Age classification: rules and edge cases

A formation takes the colour of an ICS age unit (`src/utils/age-units.ts`). The age comes
from the BRGM description (`DESCR`): a dated mention in parentheses first, else the stage names
written in the text when they refine the notation or fill a notation without age (the notation
wins when they contradict it). Then it comes from the notation prefix, and stays neutral grey
(`#CCCCCC`) when none gives one. Nothing is guessed.
`docs/descr-age-coverage.md` lists, per region, the formations that fall back on their notation
or on grey.

## Rules

- An interval is mapped to the finest unit that contains it entirely. An interval that spills
  over every unit (Stephanian-Permian, Paleozoic) gives no unit and the notation is tried.
- Compound words cover both ends: Mio-Pliocene is the Neogene, Cambro-Ordovician spills over
  both periods and falls back on the notation.
- Water, ice and the marine part (`°`) carry no age and stay grey.
- Rock type (plutonic, metamorphic, volcanic, oceanic crust, impact) is read from the words of
  `DESCR` only and drawn separately; it never changes the colour of the age.
- The adjectives of the Alpine glacial stages are read like their nouns: "würmien", "rissien",
  "mindélien" and their plurals have the bounds of Würm, Riss and Mindel, the same as the
  Weichselian, Saalian and Elsterian.
- Post-Würm and "post-würmien" are the Holocene, so "Würm à post-Würm" covers 0.115 to 0 Ma.
- A term after "anté", "ante", "pré" or "pre" gives no age. The sheet shows the mention as BRGM
  text and keeps the rows of the notation; the age comes from the other terms or from the
  notation, else the formation is grey.
- "post" before another term changes nothing: "post-saaliens" stays Saalian, "Post Viséen" stays
  Visean.
- A term repeated in the text counts once.

## Edge cases checked on the real data

- **Calcaire de Beauce (Paleogene/Neogene boundary).** The BRGM dates the Pithiviers limestone
  (`m1CPi`) to the Aquitanian, which the ICS places in the Miocene: it is coloured Miocene. When
  only the name is given (`m1Beauce`, `m1CPi` without a stage) the notation `m1` gives the
  Miocene too. The lower Beauce limestone grouped with the Étampes limestone (`g1c`) stays
  Paleogene (Oligocene). The map follows the BRGM, it does not move the boundary.
- **Argile à silex.** There is no single age: residual clays on the Eocene (`e4-g1`, `eS`,
  `e1-4`) are Paleogene by their `DESCR`, colluvium of clays with flint (`CRj`, `CRc`,
  `qCRc`) is Quaternary (notation `CR` or the stage in `DESCR`). A residual clay without
  any dated mention (`RCh`) is Quaternary by its notation. A "terre à chailles" with its stage
  written outside parentheses is dated by it: `¡j` of Centre-Val de Loire, "Terre à chailles,
  ... Bajocien (et Bathonien ?) décalcifié.", is Middle Jurassic.
- **Minerai de fer aalénien (Lower/Middle Jurassic boundary).** The ICS puts the Aalenian in
  the Middle Jurassic. `j1` of Burgundy, "Minerai de fer supra-liasique ... Aalénien", is
  coloured Middle Jurassic through its `DESCR`.

## Known limits

- A stage written outside parentheses that contradicts the notation is ignored: "Aalénien sup."
  at the end of the `j1c` description leaves the notation `j1` to decide, which gives the Lower
  Jurassic although the Aalenian is Middle Jurassic.
- An age that runs to an unrecognised word keeps only the recognised term: "tardi-würmiens à
  historiques" gives the Würm only.
- "rissiens et antérieurs" is read as the Riss.
- A range whose older end is an "anté" term keeps only its other end: "anté-Riss à Würm" gives
  the Würm.
- A stage named for what lies below the formation is read as its own: "sur cône de déjection
  mindelien" or "recouvrement continu des formations rissiennes" add the Mindel or the Riss to the
  age of the sheet. The colour does not change for these formations.
- Günz, Donau and Biber are not recognised, as no correlation with the international scale is
  accepted, so `Bv` of Provence-Alpes-Côte d'Azur, "Günz : brèches", keeps the neutral grey.
- A description that cites a rock as the main word but is about a deposit can still be
  mistaken for it when the rock is not introduced by pebbles, blocks, scree or arenite.
  "Volcano-sedimentary" is classed volcanic.
- The notation glyphs `°` and `³` have no known equivalent in the Symbol font and are
  displayed as stored. `³z` ("Tufs de source, travertins") is Quaternary.
- A local legend that is empty at load when the Local mode is already active cannot happen: the
  application always starts in the national mode and only the top bar switches to Local.
- `S_FGEOL_annotated.geojson` is not recomputed when the merged file is regenerated: delete it
  to apply new rules.
