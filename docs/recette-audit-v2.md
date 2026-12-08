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
| 6 | Oceanic pattern: Chenaillet (0823), Inzecca (1119) | Chenaillet: hatching visible, 124 `oceanique` features (`03-chenaillet-oceanique.png`). Ghisonaccia view: 32 `oceanique` features, hatching visible on sheet 1119 (`10-inzecca-oceanique.png`, v2.7.1) | conforme |
| 7 | Volcanic pattern: Agde (1040), Chaîne des Puys, Esterel | Agde: dots on the basalt flows (`04-agde-volcanique.png`), 74 `volcanique` features. Puys 1 479 and Esterel 599 features, dots visible (`11-puys-volcanique.png`, `12-esterel-volcanique.png`, v2.7.1) | conforme |
| 8 | Isolation on hover and lock, panel open then closed, "Invisibles" setting | Lock on Paléogène, panel closed with `S`: the map keeps the isolation and shows "Isolé : Paléogène" with the lift button (`05-isolation-pupitre-ferme.png`). Escape lifts the isolation first, the panel stays open. "Invisibles" stored as `geo-isolation` (`06-isolation-invisibles.png`) | conforme |
| 9 | "non précisé" line of the nested ages | Visible under Quaternaire, Jurassique and Crétacé (`01`, `02`, `03`). Kushie chose the label "indifférencié" on 2026-12-08 (v2.7.1): captures 01 to 03 still show the old "non précisé", capture 13 shows the new label | conforme |
| 10 | "Aller au contenu" link at the first Tab | First element of `<body>`, focused by the first Tab | conforme |
| 11 | Mobile 390x844: panel as a drawer and Close button | The panel opens over the map with a Close button. The first tile slid under the button because of the scroll snap | à corriger, corrigé (`scroll-padding-left`), capture `07-mobile-pupitre.png` |

## Other checks

- Sheet `OE` (0119): age Weichsélien, "0,115 à 0,0117 Ma", label "Ère / période", no duplicated BRGM description, the map colours it `pleistocene` (9 features). Opened from the link `#z=12/49.28/-0.7&f=OE&p=49.28/-0.7` (`08-fiche-oe-url.png`).
- Sheet and panel open together at 1366x768 and 1280x800: the drawer ends where the panel starts, and the sheet scrolls to its last line.
- Defect found and fixed: under a period, the sub-units of Jurassique all read "Jurassique…" once truncated. They now read "sup.", "moy.", "inf.".
- The first measure of the ages takes 2 to 3.5 s in this environment (64x40 grid): a capture taken right after a jump can show the previous measure.

## v2.7.1

Date: 2026-12-08. Tiles rebuilt with the glacial and prefixed age rules, read in Chromium with a window and GPU rendering, on the development server reached through an SSH tunnel, 1366x768. The dating rules change the unit of 117 couples (notation and description); 111 of them were already dated and change colour (7 104 polygons).

| # | Point | Observed | Status |
| --- | --- | --- | --- |
| 13 | "Âges dans la vue": "indifférencié", "Non daté par le BRGM" and its rock lines | Monts du Lyonnais, `#z=11/45.55/4.6`, panel open (`13-ages-non-date-brgm.png`): "indifférencié" under Quaternaire; "Non daté par le BRGM" 71 %, split into Métamorphique, Sédimentaire, Non classé and Plutonique. The first measure cut "indifférencié" (68 px for 64) and "Non daté par le BRGM" (131 px for 119) | à corriger, corrigé (name columns of 6em and 10.5em, no name of the tile cut) |
| 14 | Sheet numbers without a map | Sheets tab at `#z=5.2/46.6/2.4` (`14-feuilles-sans-carte.png`): counter "Feuilles 1059", 1 059 sheets and 48 lines without a map. 0001, 0004, 0009 and 0015 read "pas de carte au 1/50 000 (en mer ou non publiée)", without a notice link. The starting view lists 873 sheets; from zoom 5.2 the view holds all 1 059 | conforme |

- Sheet `Ly` "Dépôts post-wurmiens de lac et marais" (0699 Montluel, `#z=15/45.77343/5.08929`): "Holocène, 0,0117 à 0 Ma", BRGM age "Post-wurmiens".
- Sheet `Py` "Argiles palustres würmiennes (?)" (0675 Ambérieu-en-Bugey, `#z=16/45.94004/5.36217`): "Pléistocène, 0,115 à 0,0117 Ma", BRGM age "Würmiennes".
