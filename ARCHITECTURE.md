# Architecture — geo-france

Carte géologique interactive de France. MapLibre GL JS + PMTiles + BRGM BD Charm-50.

## Stack

| Couche | Technologie |
|--------|-------------|
| Bundler | Vite 8 + TypeScript 5.9 strict |
| Carte | MapLibre GL JS 6 |
| Données | PMTiles (byte-range, pas de serveur tile) |
| Déploiement | Hostinger (LiteSpeed + Cloudflare) |
| Tests | Vitest 5 |
| Lint | ESLint 10 flat config + Prettier |

## Flux de données

```
BD Charm-50 shapefile (BRGM)
  └─ scripts/convert.sh (ogr2ogr → GeoJSON → tippecanoe)
       └─ public/data/<region>.pmtiles
            └─ MapLibre GL (pmtiles:// protocol)
                 └─ src/map/region-manager.ts  → charge la source
                      └─ src/map/styles.ts → styles des couches
                           └─ src/controls/info-panel.ts → clic → ui/console/formation-page.ts → fiche dans le tiroir
```

## Répertoires clés

```
src/
  config/          regions.ts, fossils-enriched.json
  controls/        info-panel.ts (clic carte, bulle de pendage, replis WMS)
  core/            state.ts (store), events.ts (bus typé)
  map/             setup.ts, region-manager.ts, map-mode.ts, styles.ts (couches par région)
                   sheets-layer.ts (découpage des feuilles), highlight.ts (isolement)
                   view-sampler.ts (mesure de la vue), view-sheets.ts, navigate.ts
                   layer-groups.ts, active-layers.ts
  styles/          tokens.css (thèmes), console.css, drawer.css, instruments.css, fiche.css, …
  ui/console/      shell.ts (ossature), tabs.ts, view-emitter.ts, search.ts
                   settings-page.ts, sheets-page.ts, formation-page.ts, map-note.ts
  ui/console/instruments/  les sept tuiles du pupitre (probe, ages, structure, formations, rocks, position)
  ui/shared/       toast.ts, loading.ts
  utils/           geology-data.ts (classifyNotation, extractFossils, extractLithology)
                   formation-sheet.ts (modèle de données de la fiche)
                   mineral-data.ts (ROCK_DB, getRockInfo, hasUsableImage)
                   fossils-enriched.ts (getEnrichedFossils, mergeFossils)
                   view-content.ts, rose.ts, readable-name.ts, place-search.ts, …

public/
  data/            *.pmtiles (non-gittés sauf les images)
  images/rocks/    *.jpg + metadata.json + ATTRIBUTIONS.md
  manifest.webmanifest, sitemap.xml, robots.txt, og-image.svg

scripts/
  convert.sh       pipeline région → PMTiles (GDAL + tippecanoe)
  fetch-rock-images.mjs    téléchargement images roches Wikimedia Commons
  validate-rock-images.mjs CI guard : taille + quarantaine + metadata
  audit-rock-images.mjs    serveur local audit visuel (port 5174)
  fetch-fossil-enrichment.mjs  pipeline fossils-enriched.json (BRGM notices)
  build-notices.mjs  régénère src/config/notices.generated.json (`pnpm data:notices`, modes --fetch-catalogue, --compute-fractions, 1059 feuilles), chargé par notices.ts
```

## Console

L'interface tient en trois zones : la carte plein cadre, un pupitre d'instruments en bas (`.pupitre`, hors de la
carte) et, par-dessus la carte, la barre haute (recherche, onglets Feuilles et Réglages), les boutons de zoom et un
tiroir à droite (feuille basse sous 620 px). `ui/console/shell.ts` construit ce DOM par `document.createElement`
et appelle les modules de chaque zone.

- **Mesure de la vue** : `view-emitter.ts` est le seul endroit qui interroge la carte pour la vue. Après `moveend`,
  `idle`, le chargement d'une source `geology-*`, un changement de région ou de mode, avec un délai de 180 ms, il
  appelle `map/view-sampler.ts:sampleView` (grille de points, 24 par 16, 16 par 10 au-delà de trois régions) et
  émet `view:change` avec un `ViewContent` (âges, types de roche, formations dominantes). Les instruments
  s'abonnent à cet événement et ne mesurent jamais la vue eux-mêmes. Les pendages et les failles se lisent à part
  par `dipsInView` et `faultLinesInView` au même moment.
- **Instruments** (`ui/console/instruments/`) : sous le curseur, âges, pendages, failles, formations dominantes (ou
  légende BRGM de la vue en mode feuilles imprimées), types de roche, position et feuille. Survoler un âge ou une
  formation l'isole sur la carte (`map/highlight.ts`, état `isolated` du store), cliquer le garde.
- **Tiroir** : `tabs.ts` porte l'onglet courant (`tab` du store, `data-tab` sur `body`) : `vue` (tiroir fermé),
  `feuilles`, `reglages`, `fiche`. Rouvrir l'onglet actif ou Échap referme, le focus revient à l'élément d'origine.
- **Recherche** (`search.ts`) : régions si le champ est vide, feuilles locales tout de suite, lieux de l'IGN
  (Géoplateforme, sans clé) après une pause. `map/navigate.ts` charge la bonne région avant de cadrer.
- **Thèmes** : `tokens.css` (sombre par défaut, clair en option), clé `geo-theme`, événement `theme:change`. Le
  thème ne touche que l'interface : la carte (fond OSM en couleurs, formations à 0,65, contours et failles fixes)
  est la même dans les deux.

## Fiche d'une formation — flux complet

1. Clic polygone MapLibre → `info-panel.ts` (surlignage par `MI_PRINX`, replis `GetFeatureInfo` du BRGM) →
   `openFormation(feature, lngLat)` dans `ui/console/formation-page.ts`
2. `utils/formation-sheet.ts:buildFormationSheet` construit un objet figé, sans HTML :
   - `classifyNotation(notation)` → ère/période/couleur/wikiSlug, `formationAge` → unité d'âge ICS
   - `readableName(descr)` → nom lisible et ligne de lithologie
   - `extractLithology`, `extractFossils`, `getEnrichedFossils(feuille)` filtrés par âge puis `mergeFossils`,
     sans fossiles en roche cristalline ni avant le Cambrien
   - image par `FORMATION_IMAGE_OVERRIDES` puis `LITHO_PRIORITY` + `ROCK_DB`
3. `formation-page.ts:renderFormation` rend ces données dans le tiroir (en-tête à la couleur de l'unité d'âge,
   réglette `utils/time-ruler.ts`, âge, composition type, fossiles, liens). Fermer annonce `detail:close`, ce qui
   lève le surlignage ; un changement de région ou de mode, ou un clic sur une zone vide, ferme aussi la fiche.

## Enrichissement fossiles

`src/config/fossils-enriched.json` : généré par `scripts/fetch-fossil-enrichment.mjs`.
Keyed par numéro coupure BRGM zero-paddé sur 4 digits (`"0365"`, `"1001"`…).
La feature MapLibre donne `CARTE` comme entier — `.padStart(4, '0')` dans `getEnrichedFossils`.

## Images roches — pipeline qualité

```
mineral-data.ts  imageStatus: 'quarantined'
  └─ fetch-rock-images.mjs --status=quarantined
       └─ Wikimedia Commons API (scoring : TITLE_BONUS, BLACKLIST, dimensions)
            └─ public/images/rocks/<key>.jpg
                 └─ metadata.json (attribution : title, author, license, url)
                      └─ validate-rock-images.mjs (CI guard : >10KB, metadata présente, pas quarantined)
```

## Régions

`src/config/regions.ts` : tableau `REGIONS` (id, name, bounds, center, zoom).
`region-manager.ts:addGeologySource` : charge `pmtiles:///data/${regionId}.pmtiles`.
Timeout 15s + `map.on('error')` → toast si données absentes.

## Ajout d'une nouvelle région

1. Télécharger shapefile BRGM département/région
2. `scripts/convert.sh <nom>` → génère `public/data/<nom>.pmtiles`
3. Ajouter entrée dans `src/config/regions.ts`
