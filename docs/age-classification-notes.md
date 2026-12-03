# Age classification: rules and edge cases

A formation takes the colour of an ICS age unit (`src/utils/age-units.ts`). The age comes
from the first dated mention in parentheses in the BRGM description (`DESCR`), then from the
notation prefix, and stays neutral grey (`#CCCCCC`) when neither gives one. Nothing is guessed.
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

## Edge cases checked on the real data

- **Calcaire de Beauce (Paleogene/Neogene boundary).** The BRGM dates the Pithiviers limestone
  (`m1CPi`) to the Aquitanian, which the ICS places in the Miocene: it is coloured Miocene. When
  only the name is given (`m1Beauce`, `m1CPi` without a stage) the notation `m1` gives the
  Miocene too. The lower Beauce limestone grouped with the Étampes limestone (`g1c`) stays
  Paleogene (Oligocene). The map follows the BRGM, it does not move the boundary.
- **Argile à silex.** There is no single age: residual clays on the Eocene (`e4-g1`, `eS`,
  `e1-4`) are Paleogene by their `DESCR`, colluvium of clays with flint (`CRj`, `CRc`,
  `qCRc`) is Quaternary (notation `CR` or the stage in `DESCR`). A residual clay without
  any dated mention (`RCh`) is Quaternary by its notation, and a "terre à chailles" with only a
  stage written without parentheses (`¡j`) stays grey.
- **Minerai de fer aalénien (Lower/Middle Jurassic boundary).** The ICS puts the Aalenian in
  the Middle Jurassic. `j1` of Burgundy, "Minerai de fer supra-liasique ... Aalénien", is
  coloured Middle Jurassic through its `DESCR`.

## Known limits

- Only mentions in parentheses are read. A stage written outside them ("Aalénien sup." at the
  end of the `j1c` description) is ignored and the notation decides, which gives the Lower
  Jurassic for `j1c` although the Aalenian is Middle Jurassic.
- A description that cites a rock as the main word but is about a deposit can still be
  mistaken for it when the rock is not introduced by pebbles, blocks, scree or arenite.
  "Volcano-sedimentary" is classed volcanic.
- The notation glyphs `°` and `³` have no known equivalent in the Symbol font and are
  displayed as stored. `³z` ("Tufs de source, travertins") is Quaternary.
- A local legend that is empty at load when the Local mode is already active cannot happen: the
  application always starts in the national mode and only the top bar switches to Local.
- `S_FGEOL_annotated.geojson` is not recomputed when the merged file is regenerated: delete it
  to apply new rules.
