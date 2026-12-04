/**
 * Stratigraphic terms found in BD Charm-50 descriptions, with their bounds in
 * Ma (ICS 2023 scale; `ageStartMa` is the OLDER bound, like in geology-data.ts).
 *
 * Keys are lowercase without diacritics. `ere` and `periode` reuse the
 * existing values of geology-data.ts: an empty periode means that no periode
 * value exists for the term (it is then not displayed).
 *
 * Stages already known to classifyNotation share its exact bounds (checked by
 * a test). Regional or historical terms (Arenig, Dinantien, Gedinnien, etc.)
 * are approximate and attached to the nearest ICS interval.
 */
export interface StratiTerm {
  ageStartMa: number
  ageEndMa: number
  ere: string
  periode: string
}

const t = (ageStartMa: number, ageEndMa: number, ere: string, periode: string): StratiTerm => ({
  ageStartMa,
  ageEndMa,
  ere,
  periode,
})

const CENO = 'Cénozoïque'
const MESO = 'Mésozoïque'
const PALEO = 'Paléozoïque'
const PRE = 'Précambrien'

export const STRATI_TERMS: Readonly<Record<string, StratiTerm>> = {
  // Precambrien
  proterozoique: t(2500, 538.8, PRE, ''),
  paleoproterozoique: t(2500, 1600, PRE, ''),
  icartien: t(2500, 1600, PRE, ''),
  orosirien: t(2050, 1800, PRE, ''),
  mesoproterozoique: t(1600, 1000, PRE, ''),
  neoproterozoique: t(1000, 538.8, PRE, ''),
  tonien: t(1000, 720, PRE, ''),
  cryogenien: t(720, 635, PRE, ''),
  ediacarien: t(635, 538.8, PRE, ''),
  brioverien: t(670, 538.8, PRE, 'Briovérien'),

  // Paleozoique
  paleozoique: t(538.8, 251.9, PALEO, ''),
  'paleozoique inferieur': t(538.8, 419.2, PALEO, ''),
  'paleozoique superieur': t(419.2, 251.9, PALEO, ''),
  cambrien: t(538.8, 485.4, PALEO, 'Cambrien'),
  'cambrien inferieur': t(538.8, 509, PALEO, 'Cambrien'),
  'cambrien moyen': t(509, 497, PALEO, 'Cambrien'),
  'cambrien superieur': t(497, 485.4, PALEO, 'Cambrien'),
  cambro: t(538.8, 485.4, PALEO, 'Cambrien'),
  ordovicien: t(485.4, 443.8, PALEO, 'Ordovicien'),
  'ordovicien inferieur': t(485.4, 470, PALEO, 'Ordovicien'),
  'ordovicien moyen': t(470, 458.4, PALEO, 'Ordovicien'),
  'ordovicien superieur': t(458.4, 443.8, PALEO, 'Ordovicien'),
  tremadocien: t(485.4, 477.7, PALEO, 'Ordovicien'),
  arenig: t(477.7, 467.3, PALEO, 'Ordovicien'),
  llanvirn: t(467.3, 463.5, PALEO, 'Ordovicien'),
  llandeilo: t(463.5, 458.4, PALEO, 'Ordovicien'),
  caradoc: t(458.4, 449.5, PALEO, 'Ordovicien'),
  ashgill: t(449.5, 443.8, PALEO, 'Ordovicien'),
  silurien: t(443.8, 419.2, PALEO, 'Silurien'),
  llandovery: t(443.8, 433.4, PALEO, 'Silurien'),
  wenlock: t(433.4, 427.4, PALEO, 'Silurien'),
  ludlow: t(427.4, 423, PALEO, 'Silurien'),
  pridoli: t(423, 419.2, PALEO, 'Silurien'),
  devonien: t(419.2, 358.9, PALEO, 'Dévonien'),
  'devonien inferieur': t(419.2, 393.3, PALEO, 'Dévonien'),
  'devonien moyen': t(393.3, 382.7, PALEO, 'Dévonien'),
  'devonien superieur': t(382.7, 358.9, PALEO, 'Dévonien'),
  gedinnien: t(419.2, 410.8, PALEO, 'Dévonien'),
  siegenien: t(410.8, 407.6, PALEO, 'Dévonien'),
  emsien: t(407.6, 393.3, PALEO, 'Dévonien'),
  eifelien: t(393.3, 387.7, PALEO, 'Dévonien'),
  givetien: t(387.7, 382.7, PALEO, 'Dévonien'),
  frasnien: t(382.7, 372.2, PALEO, 'Dévonien'),
  famennien: t(372.2, 358.9, PALEO, 'Dévonien'),
  strunien: t(372.2, 358.9, PALEO, 'Dévonien'),
  carbonifere: t(358.9, 298.9, PALEO, 'Carbonifère'),
  'carbonifere inferieur': t(358.9, 323.2, PALEO, 'Carbonifère'),
  'carbonifere superieur': t(323.2, 298.9, PALEO, 'Carbonifère'),
  dinantien: t(358.9, 330.9, PALEO, 'Carbonifère'),
  tournaisien: t(358.9, 346.7, PALEO, 'Carbonifère'),
  viseen: t(346.7, 330.9, PALEO, 'Carbonifère'),
  namurien: t(326.4, 315.2, PALEO, 'Carbonifère'),
  westphalien: t(315.2, 306.5, PALEO, 'Carbonifère'),
  stephanien: t(306.5, 298.9, PALEO, 'Carbonifère'),
  permien: t(298.9, 251.9, PALEO, 'Permien'),
  'permien inferieur': t(298.9, 273.01, PALEO, 'Permien'),
  'permien superieur': t(259.51, 251.9, PALEO, 'Permien'),

  // Mesozoique
  mesozoique: t(251.9, 66, MESO, ''),
  trias: t(251.9, 201.4, MESO, 'Trias'),
  'trias inferieur': t(251.9, 247.2, MESO, 'Trias'),
  'trias moyen': t(247.2, 237, MESO, 'Trias'),
  'trias superieur': t(237, 201.4, MESO, 'Trias'),
  anisien: t(247.2, 242, MESO, 'Trias'),
  ladinien: t(242, 237, MESO, 'Trias'),
  carnien: t(237, 227, MESO, 'Trias'),
  norien: t(227, 208.5, MESO, 'Trias'),
  rhetien: t(208.5, 201.4, MESO, 'Trias'),
  jurassique: t(201.4, 145, MESO, 'Jurassique'),
  lias: t(201.4, 174.7, MESO, 'Jurassique'),
  'jurassique inferieur': t(201.4, 174.7, MESO, 'Jurassique'),
  dogger: t(174.7, 163.5, MESO, 'Jurassique'),
  'jurassique moyen': t(174.7, 163.5, MESO, 'Jurassique'),
  malm: t(163.5, 145, MESO, 'Jurassique'),
  'jurassique superieur': t(163.5, 145, MESO, 'Jurassique'),
  hettangien: t(201.4, 199.5, MESO, 'Jurassique'),
  sinemurien: t(199.5, 195.3, MESO, 'Jurassique'),
  pliensbachien: t(195.3, 184.2, MESO, 'Jurassique'),
  toarcien: t(184.2, 174.7, MESO, 'Jurassique'),
  aalenien: t(174.7, 170.9, MESO, 'Jurassique'),
  bajocien: t(170.3, 166.1, MESO, 'Jurassique'),
  bathonien: t(168.2, 165.3, MESO, 'Jurassique'),
  callovien: t(166.1, 163.5, MESO, 'Jurassique'),
  oxfordien: t(163.5, 157.3, MESO, 'Jurassique'),
  kimmeridgien: t(157.3, 152.1, MESO, 'Jurassique'),
  tithonien: t(152.1, 145, MESO, 'Jurassique'),
  cretace: t(145, 66, MESO, 'Crétacé'),
  senonien: t(89.8, 66, MESO, 'Crétacé'),
  'cretace inferieur': t(145, 100.5, MESO, 'Crétacé'),
  'cretace superieur': t(100.5, 66, MESO, 'Crétacé'),
  berriasien: t(145, 139.8, MESO, 'Crétacé'),
  valanginien: t(139.8, 132.6, MESO, 'Crétacé'),
  hauterivien: t(132.6, 125.77, MESO, 'Crétacé'),
  barremien: t(125.77, 121.4, MESO, 'Crétacé'),
  aptien: t(121.4, 113, MESO, 'Crétacé'),
  albien: t(113, 100.5, MESO, 'Crétacé'),
  cenomanien: t(100.5, 93.9, MESO, 'Crétacé'),
  turonien: t(93.9, 89.8, MESO, 'Crétacé'),
  coniacien: t(89.8, 86.3, MESO, 'Crétacé'),
  santonien: t(86.3, 83.6, MESO, 'Crétacé'),
  campanien: t(83.6, 72.17, MESO, 'Crétacé'),
  maastrichtien: t(72.17, 66, MESO, 'Crétacé'),

  // Cenozoique
  cenozoique: t(66, 0, CENO, ''),
  paleogene: t(66, 23.03, CENO, 'Paléogène'),
  paleocene: t(66, 56, CENO, 'Paléogène'),
  danien: t(66, 61.6, CENO, 'Paléogène'),
  thanetien: t(59.2, 56, CENO, 'Paléogène'),
  eocene: t(56, 33.9, CENO, 'Paléogène'),
  ypresien: t(56, 47.8, CENO, 'Paléogène'),
  lutetien: t(47.8, 41.2, CENO, 'Paléogène'),
  bartonien: t(41.2, 37.71, CENO, 'Paléogène'),
  priabonien: t(37.71, 33.9, CENO, 'Paléogène'),
  oligocene: t(33.9, 23.03, CENO, 'Paléogène'),
  rupelien: t(33.9, 27.82, CENO, 'Paléogène'),
  chattien: t(27.82, 23.03, CENO, 'Paléogène'),
  neogene: t(23.03, 2.58, CENO, 'Néogène'),
  miocene: t(23.03, 5.33, CENO, 'Néogène'),
  aquitanien: t(23.03, 20.44, CENO, 'Néogène'),
  burdigalien: t(20.44, 15.99, CENO, 'Néogène'),
  langhien: t(15.99, 13.82, CENO, 'Néogène'),
  serravallien: t(13.82, 11.63, CENO, 'Néogène'),
  tortonien: t(11.63, 7.25, CENO, 'Néogène'),
  messinien: t(7.25, 5.33, CENO, 'Néogène'),
  pliocene: t(5.33, 2.58, CENO, 'Néogène'),
  // Prefixes of compound intervals (Mio-Pliocene, Plio-Quaternaire, Wurm a Holocene)
  mio: t(23.03, 5.33, CENO, 'Néogène'),
  plio: t(5.33, 2.58, CENO, 'Néogène'),
  wurm: t(0.115, 0.0117, CENO, 'Quaternaire'),
  zancleen: t(5.33, 3.6, CENO, 'Néogène'),
  piacenzien: t(3.6, 2.58, CENO, 'Néogène'),
  quaternaire: t(2.58, 0, CENO, 'Quaternaire'),
  pleistocene: t(2.58, 0.0117, CENO, 'Quaternaire'),
  weichselien: t(0.115, 0.0117, CENO, 'Quaternaire'),
  holocene: t(0.0117, 0, CENO, 'Quaternaire'),
  saalien: t(0.347, 0.13, CENO, 'Quaternaire'),
  riss: t(0.347, 0.13, CENO, 'Quaternaire'),
  elsterien: t(0.478, 0.424, CENO, 'Quaternaire'),
  mindel: t(0.478, 0.424, CENO, 'Quaternaire'),
  eemien: t(0.13, 0.115, CENO, 'Quaternaire'),
  // Late glacial is part of the Weichselian; its own bounds (0.0147 to 0.0117)
  // would fall in the Holocene through the 0.01 Ma tolerance of ageUnitFor.
  tardiglaciaire: t(0.115, 0.0117, CENO, 'Quaternaire'),
  flandrien: t(0.0117, 0, CENO, 'Quaternaire'),
}

/**
 * Age mentions without usable bounds (named orogenies, radiometric dates,
 * "age incertain"): shown as BRGM text only, never converted to Ma.
 */
export const LABEL_ONLY_PATTERN = /\b(varisque|cadomien|hercynien|caledonien|alpin|age|ma)\b/
