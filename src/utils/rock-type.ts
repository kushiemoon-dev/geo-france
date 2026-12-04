// Rock type of a formation from the words of its BD Charm-50 DESCR, with the
// raw notation byte as last resort. null means no pattern on the map.
export type RockType = 'impact' | 'oceanique' | 'volcanique' | 'plutonique' | 'metamorphique'

export const ROCK_TYPE_INFO: Readonly<Record<RockType, { label: string; pattern: string }>> = {
  plutonique: { label: 'Plutonique', pattern: 'croix' },
  metamorphique: { label: 'Métamorphique', pattern: 'tirets' },
  volcanique: { label: 'Volcanique', pattern: 'points' },
  oceanique: { label: 'Océanique', pattern: 'hachures' },
  impact: { label: 'Impact', pattern: 'étoiles' },
}

const IMPACT = /breche d.impact|impactite|suevite|type (?:rochechouart|chassenon)/
const OCEANIC = /ophiolit|serpentinit|en coussins|(?<!sans )pillow|croute oceanique/
const VOLCANIC =
  /\b(?:basalt|andesit|trachyt|rhyolit|phonolit|dacit|ignimbrit|scorie|pyroclast|cinerit|basanit|ankaramit|laves?\b)|volcan|tufs? (?:soudes?|basiques?|acides?)/
const PLUTONIC_EXCLUDED = /orthogneiss|granitoide gneissique/
const PLUTONIC = /granit|granodiorit|diorit|gabbro|syenit|tonalit|monzonit/
const METAMORPHIC =
  /gneiss|micaschist|migmatit|amphibolit|eclogit|glaucophan|quartzit|corneenne|marbre|diatexit|anatexit|leptyn/

const METAMORPHIC_NO_QUARTZITE = new RegExp(METAMORPHIC.source.replace('|quartzit', ''))

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’]/g, ' ')
}

const NOTATION_BYTES: Readonly<Record<string, RockType>> = {
  ã: 'plutonique',
  æ: 'metamorphique',
  â: 'volcanique',
}

// Only a leading Symbol letter names the rock (γ3CAF, æó); a trailing one is a suffix.
function fromNotation(notation: string): RockType | null {
  return NOTATION_BYTES[[...notation][0] ?? ''] ?? null
}

// A rock cited as pebbles, blocks, scree or arenite names a deposit, not the formation.
const CITED_ROCK =
  /\b(?:galets?|blocs?|elements?|eboulis|arenes?|debris|fragments?|reliefs?)\b[^,;.]{0,40}/g
const SEDIMENTARY_HINT = /\bgres\b|fossilifere/

// Plutonic and metamorphic words both appear in some names (an eclogite
// "gabbro d'affinité", a migmatitic diorite): the earliest one names the rock.
function plutonicOrMetamorphic(text: string): RockType | null {
  const own = text.replace(CITED_ROCK, ' ')
  const pluto = PLUTONIC_EXCLUDED.test(own) ? -1 : own.search(PLUTONIC)
  const meta = SEDIMENTARY_HINT.test(own)
    ? own.search(METAMORPHIC_NO_QUARTZITE)
    : own.search(METAMORPHIC)
  if (pluto < 0 && meta < 0) return null
  if (meta < 0) return 'plutonique'
  if (pluto < 0) return 'metamorphique'
  return pluto <= meta ? 'plutonique' : 'metamorphique'
}

// Wording of sedimentary formations. They carry no ROCK_TYPE in the tiles: this
// only splits "Sédimentaire" from "Non classé" in the panel.
const SEDIMENTARY =
  /calcai|marn|argil|\bgres\b|greseu|sabl|conglom|allu|loess|limon|craie|dolom|colluv|eboul|tourb|silex|grav|cailloutis|molass|flysch|gyps|lignit|houill|charbon|depot|terrasse|moraine|glaciair|tuf calc|travertin|breche|lumachell|meulier|biocalc|calcschist|pelit|siltit|arkos|psammit|radiolarit|vase|cordon|dune|fluvi|lacust|evapor|sel gemme|anhydrit|silt|caillou|galet|bauxit|phosphat|lehm|formation superficielle|remblai|solifluxion|alterit|argilit|schiste|tuffeau|gaize|poudingue|glauconi/

export const isSedimentary = (descr: string): boolean => SEDIMENTARY.test(normalize(descr))

export function rockTypeOf(notation: string, descr: string): RockType | null {
  const text = normalize(descr)
  if (IMPACT.test(text)) return 'impact'
  if (OCEANIC.test(text)) return 'oceanique'
  if (VOLCANIC.test(text)) return 'volcanique'
  return plutonicOrMetamorphic(text) ?? fromNotation(notation)
}
