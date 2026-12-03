# Review of the map against the audit reference sites

Date: 2026-12-03. Tiles rebuilt with the age unit and rock type attributes (version 2.5.0), read in a browser on the development server. For each site the map was framed on the site and the formations actually rendered in the viewport were read (age unit, rock type, faults, overlays). "Rendered" counts are the features of the rendered tiles, so one polygon can be counted once per tile.

Statuses: **conforme** (matches the expectation), **écart BRGM** (the BRGM data itself differs, no fix on our side), **à corriger** (our defect, none left).

## Tiles

| Region | Before (MB) | After (MB) |
| --- | ---: | ---: |
| auvergne-rhone-alpes | 107 | 107 |
| bourgogne-franche-comte | 68 | 69 |
| bretagne | 30 | 30 |
| centre-val-de-loire | 32 | 32 |
| corse | 13 | 13 |
| grand-est | 48 | 48 |
| hauts-de-france | 28 | 28 |
| ile-de-france | 7 | 7 |
| normandie | 32 | 32 |
| nouvelle-aquitaine | 96 | 96 |
| occitanie | 116 | 116 |
| pays-de-la-loire | 49 | 49 |
| provence-alpes-cote-dazur | 69 | 69 |
| Total | 702 | 703 |

All 13 files are readable, carry `AGE_UNIT` and `ROCK_TYPE`, and no entity named `hydro` has an age. The first load shows a map (no empty map).

## Stratotypes

| Site | Expected | Observed | Status |
| --- | --- | --- | --- |
| Givet (0040) | Devonian (Givetian) | `devonien` 185 of 238 | conforme |
| Autun (0551) | Permian (Autunian) | `permien` 72, with Carboniferous and Quaternary around | conforme |
| Saint-Étienne (0745) | Carboniferous (Stephanian) | `carbonifere` 141 | conforme |
| Le Mans (0358) | Upper Cretaceous (Cenomanian) | `cretace-sup` 129 | conforme |
| Saumur (0485) | Upper Cretaceous (Turonian) | `cretace-sup` 69 | conforme |
| Paris (0183) | Paleogene (Lutetian) | `paleogene` 350 of 439 | conforme |
| Étampes | Oligocene (Stampian) | `paleogene` 138 | conforme |
| Lons-le-Saunier, Jura | Jurassic | `jurassique-moy` 252, other Jurassic units | conforme |

## Crystalline, volcanic, oceanic, impact

| Site | Expected | Observed | Status |
| --- | --- | --- | --- |
| La Hague (0072) | Icartian | `icartien` 29 | conforme |
| Ploumanac'h | plutonic | plutonic 86 | conforme |
| Flamanville | plutonic | plutonic 54, formation γ3CAF | conforme |
| Mont-Blanc (0704) | plutonic and metamorphic | plutonic 71, metamorphic 229 | conforme |
| Morvan | plutonic, Carboniferous | plutonic 398, `carbonifere` 265 | conforme |
| Maures | metamorphic | metamorphic 397 | conforme |
| Chaîne des Puys (0693) | volcanic, Quaternary | volcanic 161, `quaternaire` 115 (the BRGM gives no stage) | conforme |
| Agde (1040) | volcanic, Quaternary | volcanic 62, `holocene` 38 | conforme |
| Chenaillet (0823) | oceanic crust | oceanic 22 | conforme |
| Inzecca (1119) | oceanic crust | oceanic 58 | conforme |
| Champtoceaux | metamorphic (HP) | metamorphic 78 | conforme |
| Rochechouart (0687) | impact | impact 45 | conforme |
| Groix (0415) | metamorphic | no polygon: the BRGM source shapefile has no entity there, and the previous tiles had none | écart BRGM |

## Faults ("Failles & contacts")

Bray, Boulonnais, south Armorican shear zone, Rhine graben, Jura front, North Pyrenean fault, Sancerre, Barcelonnette window, Digne nappe and Corte: faults present in the viewport at each site (from 5 features at Bray to about 1500 at the Jura front). Status **conforme**. Whether the south Armorican shear zone is cut at the sheet limits was not judged: that needs a visual reading of the line.

## Overlays ("Surcharges")

| Site | Observed | Status |
| --- | --- | --- |
| Pays de Caux | overlay present (157) | conforme |
| Mulhouse potash basin | overlay present (78) | conforme |
| Northern coal basin | no Carboniferous at the surface | conforme |
| Sables des Landes | no overlay: the Landes sand is an ordinary BRGM formation | écart BRGM |
| Paris embankments, Sologne | no overlay layer at all in the BRGM data of Île-de-France and Centre-Val de Loire (same count in the previous tiles) | écart BRGM |

## Coast and limits

Étretat, Camargue and the bay of Somme render formations in the viewport (102, 1276 and 389 features). Whether the edge of the formations follows the OpenStreetMap coastline was not judged: that needs a visual reading. The junction of neighbouring sheets and the rotation of the dips were not judged by reading numbers: they need a visual reading, not done here.

## Other corrections

| Check | Observed | Status |
| --- | --- | --- |
| Reims in Grand Est | sheets 0132 Reims, 0158 Épernay, Montmirail and Esternay are in Grand Est (129 sheets) | conforme |
| Notices follow the view | 129 sheets on the whole region, 2 (Fismes, Reims) zoomed on Reims | conforme |
| Formation γ3CAF | sheet 0072 (Cotentin), age "Varisque à pré-Varisque" from the BRGM, BRGM description, composition marked as indicative | conforme |
| Legend not empty | national legend from Holocene to Icartian, no "Roches cristallines" entry, local legend sorted by age | conforme |
| Corsica complete | 21 sheets (Bastia, Calvi, Saint-Florent...), was 7 | conforme |
| Overseas territories | five territories in the selector, BRGM printed map visible, notice "Carte BRGM en image, formations non interrogeables" in the legend and the notices, layer controls and local mode off, clean return to a mainland region, no console error | conforme |
| Notice links | still `http://ficheinfoterre.brgm.fr/...` | écart BRGM (checked: the host does not answer in `https`, only in `http`) |

## Rock type rendering

A pattern layer and an outline layer were compared on the Chaîne des Puys (zooms 9 and 12), the Chenaillet and Rochechouart. The pattern was kept: the outline hid the age colours at small scales. The outline layer was removed.

## Console interface acceptance run

Date: 2026-12-03. Branch `refonte/ui-console`, development server, Chromium without a window and without GPU. Each scenario was run at 1280 by 800, 900 by 1000 and 420 by 800 pixels, in the dark and in the light theme (six runs).

| Scenario | Result |
| --- | --- |
| France view and a region (`?region=bretagne`) load, no horizontal scroll at any size | conforme |
| Search "carhaix": sheets at once, places from the IGN, picking the sheet frames it (sheet 0277) | conforme |
| Click on a formation opens the sheet in the drawer, titled by its readable name (for example "Formation de Pont-Buis") | conforme |
| Click on an age keeps its isolation on the map, a second click lifts it | conforme |
| Sheets tab: 73 sheets in view in Brittany, 60 rows listed, click frames the sheet | conforme |
| Printed sheets mode: the formations tile becomes "Légende de la feuille" | conforme |
| Overseas (La Réunion): notice on the map, background and layer controls off, no measure | conforme |
| Map visible at load at 420 px (78 % of the height), bottom sheet drawer | conforme |
| Keyboard path: skip link, brand, search, tabs, zoom, map, instrument panel | conforme |
| Reduced motion: animations and transitions reduced to a few microseconds | conforme |

Defects found and fixed during the run: dips measured before their symbols were placed (the measure now also reruns when the map goes idle), a late IGN answer reopening the search list after a pick, the search list taking keyboard focus, text over age colours below WCAG AA, and at 900 px the drawer covering the Settings tab and the zoom buttons.

Not covered: the real BRGM WMS latency (the printed mode anomaly was not reproduced), a run on a physical touch screen, and `scripts/measure-national-load.mjs`.
