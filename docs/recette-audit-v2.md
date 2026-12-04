# Visual review of the audit v2 fixes

Date: 2026-12-04. Tiles rebuilt with the new dating and rock type rules, read in Chromium (headless, software rendering) on the development server, 1366x768 unless stated. Captures are in `docs/recette-v2/`.

Statuses: **conforme** (matches the expectation), **écart BRGM** (the BRGM data itself differs, no fix on our side), **à corriger** (our defect, fixed in this work before the end).

| # | Point | Observed | Status |
| --- | --- | --- | --- |
| 1 | Colours by age | Counts of features drawn at zoom 10: Givet `devonien` 199 (top); Saint-Étienne `carbonifere` 945; Le Mans `cretace-sup` 755; Paris `paleogene` 666; Jura `jurassique-moy` 610 and `jurassique-sup` 592. Capture `01-paris-ages.png` | conforme |
| 2 | Joins between neighbouring 1/50 000 sheets | Capture `01-paris-ages.png`: formations continue across the limits of sheets 0153/0154, 0182/0183, 0184/0185 | conforme |
| 3 | Formations stop at the coast | Capture `04-agde-volcanique.png`: the fills stop at the shoreline | conforme |
| 4 | Substratum without holes when "Surcharges" is off | Capture `09-substratum-sans-surcharges.png` (surcharge layers hidden): no gaps in the fill | conforme |
| 5 | Impact pattern (stars), Rochechouart (0687) | Capture `02-rochechouart-impact.png`: stars on the breccias, 10 `impact` features in view | conforme |
| 6 | Oceanic pattern: Chenaillet (0823), Inzecca (1119) | Chenaillet: hatching visible, 124 `oceanique` features (`03-chenaillet-oceanique.png`). Ghisonaccia view: 32 `oceanique` features (data count, no capture) | conforme |
| 7 | Volcanic pattern: Agde (1040), Chaîne des Puys, Esterel | Agde: dots on the basalt flows (`04-agde-volcanique.png`), 74 `volcanique` features. Puys 1 479 and Esterel 599 features (data counts, no capture) | conforme |
| 8 | Isolation on hover and lock, panel open then closed, "Invisibles" setting | Lock on Paléogène, panel closed with `S`: the map keeps the isolation and shows "Isolé : Paléogène" with the lift button (`05-isolation-pupitre-ferme.png`). Escape lifts the isolation first, the panel stays open. "Invisibles" stored as `geo-isolation` (`06-isolation-invisibles.png`) | conforme |
| 9 | "non précisé" line of the nested ages | Visible under Quaternaire, Jurassique and Crétacé (`01`, `02`, `03`). The wording is provisional: to validate on these captures | à valider par Kushie |
| 10 | "Aller au contenu" link at the first Tab | First element of `<body>`, focused by the first Tab | conforme |
| 11 | Mobile 390x844: panel as a drawer and Close button | The panel opens over the map with a Close button. The first tile slid under the button because of the scroll snap | à corriger, corrigé (`scroll-padding-left`), capture `07-mobile-pupitre.png` |

## Other checks

- Sheet `OE` (0119): age Weichsélien, "0,115 à 0,0117 Ma", label "Ère / période", no duplicated BRGM description, the map colours it `pleistocene` (9 features). Opened from the link `#z=12/49.28/-0.7&f=OE&p=49.28/-0.7` (`08-fiche-oe-url.png`).
- Sheet and panel open together at 1366x768 and 1280x800: the drawer ends where the panel starts, and the sheet scrolls to its last line.
- Defect found and fixed: under a period, the sub-units of Jurassique all read "Jurassique…" once truncated. They now read "sup.", "moy.", "inf.".
- The first measure of the ages takes 2 to 3.5 s in this environment (64x40 grid): a capture taken right after a jump can show the previous measure.
