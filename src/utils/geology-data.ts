// ICS (International Chronostratigraphic Chart) classification for BD Charm-50 NOTATION codes
import { FOSSIL_GROUPS, FOSSIL_CANONICAL, FOSSIL_AGE_RANGES } from './fossil-vocabulary.ts'
export { FOSSIL_CANONICAL }

export interface GeologyEntry {
  ere: string
  periode: string
  systeme: string
  etage: string
  color: string
  ageStartMa?: number
  ageEndMa?: number
  wikiSlug?: string
  summary?: string
}

const FALLBACK: GeologyEntry = {
  ere: '',
  periode: 'Indéterminé',
  systeme: '',
  etage: '',
  color: '#CCCCCC',
}

// Prefix rules ordered longest-first for correct matching
const PREFIX_RULES: ReadonlyArray<{ prefixes: readonly string[]; entry: GeologyEntry }> = [
  // Composite / transition notations (longest first)
  {
    prefixes: ['LMz-T', 'LMz'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. inf. (Lias)',
      etage: '',
      color: '#34B2E8',
      ageStartMa: 201.4,
      ageEndMa: 174.7,
      wikiSlug: 'Lias_(stratigraphie)',
      summary:
        'Lias, base du Jurassique. Marnes, calcaires argileux et schistes bitumineux déposés en milieu marin peu profond.',
    },
  },
  {
    prefixes: ['MzM'],
    entry: {
      ere: 'Mésozoïque',
      periode: '',
      systeme: '',
      etage: '',
      color: '#67C5B0',
      ageStartMa: 251.9,
      ageEndMa: 66.0,
      wikiSlug: 'Mésozoïque',
      summary: "Ère Mésozoïque (251-66 Ma). Roches métamorphiques d'âge mésozoïque.",
    },
  },
  {
    prefixes: ['MzS'],
    entry: {
      ere: 'Mésozoïque',
      periode: '',
      systeme: '',
      etage: '',
      color: '#67C5B0',
      ageStartMa: 251.9,
      ageEndMa: 66.0,
      wikiSlug: 'Mésozoïque',
      summary: "Ère Mésozoïque (251-66 Ma). Roches sédimentaires d'âge mésozoïque indifférencié.",
    },
  },
  {
    prefixes: ['MzR'],
    entry: {
      ere: 'Mésozoïque',
      periode: '',
      systeme: '',
      etage: '',
      color: '#67C5B0',
      ageStartMa: 251.9,
      ageEndMa: 66.0,
      wikiSlug: 'Mésozoïque',
      summary: "Ère Mésozoïque (251-66 Ma). Roches magmatiques d'âge mésozoïque.",
    },
  },
  {
    prefixes: ['Mz'],
    entry: {
      ere: 'Mésozoïque',
      periode: '',
      systeme: '',
      etage: '',
      color: '#67C5B0',
      ageStartMa: 251.9,
      ageEndMa: 66.0,
      wikiSlug: 'Mésozoïque',
      summary: 'Ère Mésozoïque (251-66 Ma). Terrains mésozoïques indifférenciés.',
    },
  },
  {
    prefixes: ['TLB'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Trias-Lias',
      systeme: '',
      etage: '',
      color: '#812B92',
      ageStartMa: 251.9,
      ageEndMa: 174.7,
      wikiSlug: 'Trias_(période)',
      summary:
        'Transition Trias-Lias. Formations de la limite entre Trias supérieur et Jurassique inférieur.',
    },
  },
  {
    prefixes: ['Lã1', 'Lã5', 'Lã'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. inf. (Lias)',
      etage: '',
      color: '#34B2E8',
      ageStartMa: 201.4,
      ageEndMa: 174.7,
      wikiSlug: 'Lias_(stratigraphie)',
      summary:
        'Lias, base du Jurassique. Marnes, calcaires argileux et schistes bitumineux déposés en milieu marin peu profond.',
    },
  },

  // Miocene uppercase subdivisions
  {
    prefixes: ['Mp-u', 'Mp'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Néogène',
      systeme: 'Miocène moy.-sup.',
      etage: '',
      color: '#FFFF00',
      ageStartMa: 15.99,
      ageEndMa: 5.33,
      wikiSlug: 'Miocène',
      summary:
        'Miocène moyen à supérieur. Période de réchauffement climatique avec dépôt de calcaires lacustres, molasses et sables.',
    },
  },
  {
    prefixes: ['Mu'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Néogène',
      systeme: 'Miocène sup.',
      etage: '',
      color: '#FFFF00',
      ageStartMa: 11.63,
      ageEndMa: 5.33,
      wikiSlug: 'Miocène_supérieur',
      summary:
        'Miocène supérieur (Tortonien-Messinien). Régression marine et début de la crise de salinité messinienne en Méditerranée.',
    },
  },
  {
    prefixes: ['Mv'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Néogène',
      systeme: 'Miocène moy.',
      etage: '',
      color: '#FFFF00',
      ageStartMa: 15.99,
      ageEndMa: 11.63,
      wikiSlug: 'Miocène_moyen',
      summary:
        'Miocène moyen (Langhien-Serravallien). Optimum climatique du Miocène avec faunes marines diversifiées.',
    },
  },
  {
    prefixes: ['Mx'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Néogène',
      systeme: 'Miocène inf.',
      etage: '',
      color: '#FFFF00',
      ageStartMa: 23.03,
      ageEndMa: 15.99,
      wikiSlug: 'Miocène_inférieur',
      summary:
        'Miocène inférieur (Aquitanien-Burdigalien). Transgression marine et dépôt de faluns riches en mollusques.',
    },
  },
  {
    prefixes: ['M'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Néogène',
      systeme: 'Miocène',
      etage: '',
      color: '#FFFF00',
      ageStartMa: 23.03,
      ageEndMa: 5.33,
      wikiSlug: 'Miocène',
      summary:
        'Miocène (23-5 Ma). Époque de diversification des mammifères et de formation des chaînes alpines.',
    },
  },

  // Quaternaire uppercase
  {
    prefixes: ['Q'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: '',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary:
        'Quaternaire (2.58 Ma - actuel). Alternance de périodes glaciaires et interglaciaires, formations superficielles et alluviales.',
    },
  },

  // Cretace inf. subdivisions (n2, n4)
  {
    prefixes: ['n4'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé inf.',
      etage: 'Barrémien',
      color: '#7ECD74',
      ageStartMa: 125.77,
      ageEndMa: 121.4,
      wikiSlug: 'Barrémien',
      summary:
        'Barrémien. Étage du Crétacé inférieur marqué par des calcaires urgoniens récifaux et des marnes à ammonites.',
    },
  },
  {
    prefixes: ['n2'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé inf.',
      etage: 'Valanginien',
      color: '#7ECD74',
      ageStartMa: 139.8,
      ageEndMa: 132.6,
      wikiSlug: 'Valanginien',
      summary:
        "Valanginien. Étage du Crétacé inférieur avec calcaires, marnes et faunes d'ammonites diversifiées.",
    },
  },

  // Alterites / weathering
  {
    prefixes: ['a1'],
    entry: {
      ere: '',
      periode: 'Altérites',
      systeme: '',
      etage: '',
      color: '#E8D0A0',
      summary:
        "Altérites et formations résiduelles. Produits d'altération in situ des roches sous-jacentes.",
    },
  },
  {
    prefixes: ['aã'],
    entry: {
      ere: '',
      periode: 'Roches cristallines',
      systeme: '',
      etage: '',
      color: '#E36DAA',
      summary:
        'Roches cristallines altérées. Socle métamorphique ou magmatique avec altération superficielle.',
    },
  },

  // Eocene subdivisions (longest prefixes first)
  {
    prefixes: ['e7'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Paléogène',
      systeme: 'Éocène sup.',
      etage: 'Priabonien',
      color: '#FDB46C',
      ageStartMa: 37.71,
      ageEndMa: 33.9,
      wikiSlug: 'Priabonien',
      summary:
        "Priabonien. Dernier étage de l'Éocène, marqué par un refroidissement global et le début de la glaciation antarctique.",
    },
  },
  {
    prefixes: ['e6'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Paléogène',
      systeme: 'Éocène moy.',
      etage: 'Bartonien',
      color: '#FDB46C',
      ageStartMa: 41.2,
      ageEndMa: 37.71,
      wikiSlug: 'Bartonien',
      summary:
        "Bartonien. Étage de l'Éocène moyen avec calcaires lacustres et gypse dans le Bassin parisien.",
    },
  },
  {
    prefixes: ['e5'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Paléogène',
      systeme: 'Éocène moy.',
      etage: 'Lutétien',
      color: '#FDB46C',
      ageStartMa: 47.8,
      ageEndMa: 41.2,
      wikiSlug: 'Lutétien',
      summary:
        'Lutétien. Étage défini à Paris (Lutèce), calcaire grossier exploité comme pierre de construction.',
    },
  },
  {
    prefixes: ['e3', 'e4'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Paléogène',
      systeme: 'Éocène inf.',
      etage: 'Yprésien',
      color: '#FDB46C',
      ageStartMa: 56.0,
      ageEndMa: 47.8,
      wikiSlug: 'Yprésien',
      summary:
        "Yprésien. Éocène inférieur marqué par l'optimum thermique du Paléocène-Éocène et des argiles à lignites.",
    },
  },
  {
    prefixes: ['e1', 'e2'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Paléogène',
      systeme: 'Éocène',
      etage: '',
      color: '#FDB46C',
      ageStartMa: 56.0,
      ageEndMa: 33.9,
      wikiSlug: 'Éocène',
      summary:
        'Éocène (56-34 Ma). Époque de climat chaud avec faunes tropicales en France et formation du calcaire de Paris.',
    },
  },

  // Cretace superieur
  {
    prefixes: ['c6'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé sup.',
      etage: 'Maastrichtien',
      color: '#BFE48A',
      ageStartMa: 72.17,
      ageEndMa: 66.0,
      wikiSlug: 'Maastrichtien',
      summary:
        "Maastrichtien. Dernier étage du Crétacé, terminé par l'extinction massive K-Pg. Craie et calcaires crayeux.",
    },
  },
  {
    prefixes: ['c5'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé sup.',
      etage: 'Campanien',
      color: '#E2F2B0',
      ageStartMa: 83.6,
      ageEndMa: 72.17,
      wikiSlug: 'Campanien',
      summary:
        'Campanien. Craie blanche à silex, riche en foraminifères et échinodermes. Haut niveau marin global.',
    },
  },
  {
    prefixes: ['c4'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé sup.',
      etage: 'Santonien',
      color: '#E2F2B0',
      ageStartMa: 86.3,
      ageEndMa: 83.6,
      wikiSlug: 'Santonien',
      summary:
        'Santonien. Étage défini à Saintes (Charente-Maritime). Craie et calcaires de plate-forme.',
    },
  },
  {
    prefixes: ['c3'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé sup.',
      etage: 'Coniacien',
      color: '#BFE48A',
      ageStartMa: 89.8,
      ageEndMa: 86.3,
      wikiSlug: 'Coniacien',
      summary:
        'Coniacien. Étage défini à Cognac. Craie à inocérames et formations crayeuses de plate-forme.',
    },
  },
  {
    prefixes: ['c2'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé sup.',
      etage: 'Turonien',
      color: '#A6D468',
      ageStartMa: 93.9,
      ageEndMa: 89.8,
      wikiSlug: 'Turonien',
      summary:
        'Turonien. Étage défini en Touraine. Tuffeau blanc, calcaires crayeux et craie à silex.',
    },
  },
  {
    prefixes: ['c1'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé sup.',
      etage: 'Cénomanien',
      color: '#A6D468',
      ageStartMa: 100.5,
      ageEndMa: 93.9,
      wikiSlug: 'Cénomanien',
      summary:
        'Cénomanien. Étage défini au Mans (Cenomanum). Sables, grès glauconieux et calcaires. Transgression marine majeure.',
    },
  },

  // Cretace inferieur
  {
    prefixes: ['n6'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé inf.',
      etage: 'Albien',
      color: '#7ECD74',
      ageStartMa: 113.0,
      ageEndMa: 100.5,
      wikiSlug: 'Albien',
      summary:
        "Albien. Argiles et sables (sables verts). Important aquifère du Bassin parisien (nappe de l'Albien).",
    },
  },
  {
    prefixes: ['n5'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé inf.',
      etage: 'Aptien',
      color: '#7ECD74',
      ageStartMa: 121.4,
      ageEndMa: 113.0,
      wikiSlug: 'Aptien',
      summary:
        "Aptien. Étage défini à Apt (Vaucluse). Marnes, calcaires et grès avec faune d'ammonites et rudistes.",
    },
  },
  // Undifferentiated Lower Cretaceous (n1, n3, bare n...), after n2/n4/n5/n6 sub-stages
  {
    prefixes: ['n'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: 'Crétacé inf.',
      etage: '',
      color: '#7ECD74',
      ageStartMa: 145.0,
      ageEndMa: 100.5,
      wikiSlug: 'Crétacé_inférieur',
      summary:
        'Crétacé inférieur (145-100 Ma) indifférencié. Calcaires, marnes et grès de plate-forme.',
    },
  },

  // Jurassique superieur
  {
    prefixes: ['j7'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. sup.',
      etage: 'Tithonien',
      color: '#B3D4FF',
      ageStartMa: 152.1,
      ageEndMa: 145.0,
      wikiSlug: 'Tithonien',
      summary:
        "Tithonien. Dernier étage du Jurassique. Calcaires lithographiques et faunes d'ammonites diversifiées.",
    },
  },
  // Uppercase 'J6' is a local notation equivalent to 'j6' (Kimmeridgian) on some sheets
  {
    prefixes: ['j6', 'J6'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. sup.',
      etage: 'Kimméridgien',
      color: '#B3D4FF',
      ageStartMa: 157.3,
      ageEndMa: 152.1,
      wikiSlug: 'Kimméridgien',
      summary:
        'Kimméridgien. Calcaires et marnes de plate-forme. Roche-mère pétrolifère importante (schistes bitumineux).',
    },
  },
  {
    prefixes: ['j5'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. sup.',
      etage: 'Oxfordien',
      color: '#B3D4FF',
      ageStartMa: 163.5,
      ageEndMa: 157.3,
      wikiSlug: 'Oxfordien',
      summary:
        'Oxfordien. Calcaires récifaux et marnes. Étage riche en coraux, spongiaires et ammonites.',
    },
  },

  // Jurassique moyen
  {
    prefixes: ['j4'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. moy.',
      etage: 'Callovien',
      color: '#80CFFF',
      ageStartMa: 166.1,
      ageEndMa: 163.5,
      wikiSlug: 'Callovien',
      summary:
        "Callovien. Marnes et calcaires oolithiques. Riche faune d'ammonites et de brachiopodes.",
    },
  },
  {
    prefixes: ['j3'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. moy.',
      etage: 'Bajocien',
      color: '#80CFFF',
      ageStartMa: 170.3,
      ageEndMa: 166.1,
      wikiSlug: 'Bajocien',
      summary:
        'Bajocien. Étage défini à Bayeux. Calcaires oolithiques et marnes. Riche en ammonites et brachiopodes.',
    },
  },

  // Jurassique inferieur
  {
    prefixes: ['j2'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. inf.',
      etage: 'Sinémurien',
      color: '#34B2E8',
      ageStartMa: 199.5,
      ageEndMa: 195.3,
      wikiSlug: 'Sinémurien',
      summary:
        'Sinémurien. Étage défini à Semur-en-Auxois. Calcaires à gryphées et marnes à ammonites.',
    },
  },
  {
    prefixes: ['j1'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. inf.',
      etage: 'Hettangien',
      color: '#34B2E8',
      ageStartMa: 201.4,
      ageEndMa: 199.5,
      wikiSlug: 'Hettangien',
      summary:
        'Hettangien. Premier étage du Jurassique, défini à Hettange (Moselle). Calcaires et dolomies.',
    },
  },

  // Lias
  {
    prefixes: ['l4'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. inf. (Lias)',
      etage: 'Toarcien',
      color: '#34B2E8',
      ageStartMa: 184.2,
      ageEndMa: 174.7,
      wikiSlug: 'Toarcien',
      summary:
        'Toarcien. Étage défini à Thouars. Schistes cartons bitumineux et marnes à ammonites. Crise océanique anoxique.',
    },
  },
  {
    prefixes: ['l3'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. inf. (Lias)',
      etage: 'Pliensbachien',
      color: '#34B2E8',
      ageStartMa: 195.3,
      ageEndMa: 184.2,
      wikiSlug: 'Pliensbachien',
      summary:
        "Pliensbachien. Calcaires argileux et marnes. Riche faune d'ammonites et de bélemnites.",
    },
  },
  {
    prefixes: ['l2'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. inf. (Lias)',
      etage: 'Sinémurien',
      color: '#34B2E8',
      ageStartMa: 199.5,
      ageEndMa: 195.3,
      wikiSlug: 'Sinémurien',
      summary: 'Sinémurien. Calcaires à gryphées et marnes à ammonites.',
    },
  },
  {
    prefixes: ['l1'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: 'Jur. inf. (Lias)',
      etage: 'Hettangien',
      color: '#34B2E8',
      ageStartMa: 201.4,
      ageEndMa: 199.5,
      wikiSlug: 'Hettangien',
      summary: 'Hettangien. Premier étage du Jurassique. Calcaires et dolomies de transgression.',
    },
  },

  // Quaternaire (multi-prefix)
  {
    prefixes: ['Hydro', 'HYDRO', 'hydro', 'GLB', '°'],
    entry: {
      ere: '',
      periode: 'Domaine marin/hydro',
      systeme: '',
      etage: '',
      color: '#C8E8FF',
      summary:
        "Domaine marin et hydrographique. Zones immergées ou formations liées aux cours d'eau.",
    },
  },
  {
    prefixes: ['SGH'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: '',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary: 'Quaternaire. Formations superficielles et dépôts glaciaires ou périglaciaires.',
    },
  },
  {
    prefixes: ['SL', 'VL'],
    entry: {
      ere: '',
      periode: 'Domaine marin/hydro',
      systeme: '',
      etage: '',
      color: '#C8E8FF',
      summary: 'Domaine marin et littoral. Formations côtières et sédiments marins actuels.',
    },
  },
  {
    prefixes: ['SC'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: '',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary: 'Quaternaire. Formations superficielles, colluvions et dépôts de pente.',
    },
  },
  {
    prefixes: ['CF'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: '',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary: 'Quaternaire. Cônes de déjection et formations alluviales torrentielles.',
    },
  },
  {
    prefixes: ['LP'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: '',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary: 'Quaternaire. Formations lacustres et palustres.',
    },
  },
  {
    prefixes: ['OE'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: '',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary: 'Quaternaire. Formations éoliennes, loess et sables éoliens.',
    },
  },
  {
    prefixes: ['Tz'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: '',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary: 'Quaternaire. Tourbieres et formations organiques actuelles.',
    },
  },
  {
    prefixes: ['Fz', 'Fy', 'Fx', 'Fw', 'Fv', 'Fu'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: '',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary: 'Quaternaire. Alluvions fluviatiles de différents niveaux de terrasses.',
    },
  },
  {
    prefixes: ['B-'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: 'Formations superficielles',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary: 'Formations superficielles quaternaires. Dépôts meubles recouvrant le substratum.',
    },
  },

  // Single-char: Eocene generic, must come after e1-e7
  {
    prefixes: ['e'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Paléogène',
      systeme: 'Éocène',
      etage: '',
      color: '#FDB46C',
      ageStartMa: 56.0,
      ageEndMa: 33.9,
      wikiSlug: 'Éocène',
      summary:
        'Éocène (56-34 Ma). Climat subtropical en France, calcaires lacustres et formations détritiques.',
    },
  },

  // Cretace generic (after c1-c6)
  {
    prefixes: ['c'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Crétacé',
      systeme: '',
      etage: '',
      color: '#A6D468',
      ageStartMa: 145.0,
      ageEndMa: 66.0,
      wikiSlug: 'Crétacé',
      summary:
        "Crétacé (145-66 Ma). Dernière période du Mésozoïque, terminée par l'extinction K-Pg. Craie, calcaires et grès.",
    },
  },

  // Jurassique / Lias generic (after j1-j7, l1-l4)
  {
    prefixes: ['j', 'l'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Jurassique',
      systeme: '',
      etage: '',
      color: '#34B2E8',
      ageStartMa: 201.4,
      ageEndMa: 145.0,
      wikiSlug: 'Jurassique',
      summary:
        'Jurassique (201-145 Ma). Calcaires, marnes et dolomies de plate-forme. Faunes marines riches en ammonites.',
    },
  },

  // Other periods
  {
    prefixes: ['p'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Néogène',
      systeme: 'Pliocène',
      etage: '',
      color: '#FFFF99',
      ageStartMa: 5.33,
      ageEndMa: 2.58,
      wikiSlug: 'Pliocène',
      summary:
        'Pliocène (5.3-2.6 Ma). Refroidissement progressif et mise en place des paysages actuels. Sables, argiles et formations lacustres.',
    },
  },
  {
    prefixes: ['m'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Néogène',
      systeme: 'Miocène',
      etage: '',
      color: '#FFFF00',
      ageStartMa: 23.03,
      ageEndMa: 5.33,
      wikiSlug: 'Miocène',
      summary:
        'Miocène (23-5 Ma). Diversification des mammifères, formation des Alpes. Molasses, calcaires lacustres et faluns.',
    },
  },
  {
    prefixes: ['g'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Paléogène',
      systeme: 'Oligocène',
      etage: '',
      color: '#FDC07A',
      ageStartMa: 33.9,
      ageEndMa: 23.03,
      wikiSlug: 'Oligocène',
      summary:
        "Oligocène (34-23 Ma). Rifting européen, formation des fosses d'effondrement. Calcaires lacustres et marnes.",
    },
  },
  {
    prefixes: ['t'],
    entry: {
      ere: 'Mésozoïque',
      periode: 'Trias',
      systeme: '',
      etage: '',
      color: '#812B92',
      ageStartMa: 251.9,
      ageEndMa: 201.4,
      wikiSlug: 'Trias',
      summary:
        'Trias (252-201 Ma). Première période du Mésozoïque. Grès, évaporites et dolomies en milieu continental à marin peu profond.',
    },
  },
  {
    prefixes: ['r'],
    entry: {
      ere: 'Paléozoïque',
      periode: 'Permien',
      systeme: '',
      etage: '',
      color: '#F04028',
      ageStartMa: 298.9,
      ageEndMa: 251.9,
      wikiSlug: 'Permien',
      summary:
        'Permien (299-252 Ma). Dernière période du Paléozoïque, terminée par la plus grande extinction de masse. Grès rouges et évaporites.',
    },
  },
  {
    prefixes: ['h'],
    entry: {
      ere: 'Paléozoïque',
      periode: 'Carbonifère',
      systeme: '',
      etage: '',
      color: '#67A599',
      ageStartMa: 358.9,
      ageEndMa: 298.9,
      wikiSlug: 'Carbonifère',
      summary:
        'Carbonifère (359-299 Ma). Grandes forêts houillères et formation du charbon. Schistes, grès et calcaires.',
    },
  },
  {
    prefixes: ['d'],
    entry: {
      ere: 'Paléozoïque',
      periode: 'Dévonien',
      systeme: '',
      etage: '',
      color: '#CB8C37',
      ageStartMa: 419.2,
      ageEndMa: 358.9,
      wikiSlug: 'Dévonien',
      summary:
        'Dévonien (419-359 Ma). Âge des poissons. Calcaires récifaux, schistes et grès. Orogène hercynien débutant.',
    },
  },
  {
    prefixes: ['s'],
    entry: {
      ere: 'Paléozoïque',
      periode: 'Silurien',
      systeme: '',
      etage: '',
      color: '#B3E1B6',
      ageStartMa: 443.8,
      ageEndMa: 419.2,
      wikiSlug: 'Silurien',
      summary:
        'Silurien (444-419 Ma). Premières plantes terrestres. Schistes à graptolites et calcaires récifaux.',
    },
  },
  {
    prefixes: ['o'],
    entry: {
      ere: 'Paléozoïque',
      periode: 'Ordovicien',
      systeme: '',
      etage: '',
      color: '#009270',
      ageStartMa: 485.4,
      ageEndMa: 443.8,
      wikiSlug: 'Ordovicien',
      summary:
        'Ordovicien (485-444 Ma). Grande diversification marine. Schistes, grès armoricain et glaciation fini-ordovicienne.',
    },
  },
  {
    prefixes: ['k'],
    entry: {
      ere: 'Paléozoïque',
      periode: 'Cambrien',
      systeme: '',
      etage: '',
      color: '#7FA08C',
      ageStartMa: 538.8,
      ageEndMa: 485.4,
      wikiSlug: 'Cambrien',
      summary:
        'Cambrien (539-485 Ma). Explosion cambrienne de la vie marine. Grès, schistes et calcaires à trilobites.',
    },
  },
  {
    prefixes: ['b'],
    entry: {
      ere: 'Précambrien',
      periode: 'Briovérien',
      systeme: '',
      etage: '',
      color: '#F4B8D4',
      ageStartMa: 670,
      ageEndMa: 538.8,
      wikiSlug: 'Briovérien',
      summary:
        'Briovérien (Néoprotérozoïque). Formations sédimentaires et volcaniques du Massif armoricain. Schistes et grauwackes.',
    },
  },

  // Roches cristallines
  // Bare accents added by scripts/audit-notation-colors.mjs: ä, ë, û, å, ì, ò, í, ü, Á, Ù
  // cover magmatic/metamorphic basement rocks not matched by the composite Èæ/¥/etc. codes.
  {
    prefixes: [
      'Èæ',
      'ã',
      'î',
      'ó',
      'Ã',
      'Õ',
      'ñ',
      'Å',
      'Û',
      '¥',
      'Ê',
      'ï',
      'â',
      'ä',
      'ë',
      'û',
      'å',
      'ì',
      'ò',
      'í',
      'ü',
      'Á',
      'Ù',
    ],
    entry: {
      ere: '',
      periode: 'Roches cristallines',
      systeme: '',
      etage: '',
      color: '#E36DAA',
      summary:
        'Roches cristallines. Granites, gneiss, micaschistes et autres roches du socle métamorphique et magmatique.',
    },
  },

  // Quaternaire catch-all (single chars)
  // G/J/T/H added by audit: moraines/glacial deposits (G), torrential alluvium (J),
  // peat (T), clayey complex/surficial formations (H). 'J6' is handled above (Jurassic).
  // 'A', 'B' (no hyphen), and 'P' are deliberately left uncovered: ambiguous notations
  // (alterite vs glacial deposit for A, Precambrian basement vs Quaternary volcanism for B,
  // crystalline pegmatite vs Quaternary clay for P), better grey than wrongly classified.
  {
    prefixes: ['q', 'F', 'C', 'D', 'E', 'K', 'S', 'U', 'X', 'R', 'G', 'J', 'T', 'H'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: '',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary: 'Quaternaire. Formations superficielles, alluvions et dépôts récents.',
    },
  },
  {
    prefixes: ['³'],
    entry: {
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
      systeme: '',
      etage: '',
      color: '#F9F97F',
      ageStartMa: 2.58,
      ageEndMa: 0,
      wikiSlug: 'Quaternaire',
      summary: 'Quaternaire. Formations superficielles et dépôts récents.',
    },
  },

  // Alterites
  {
    prefixes: ['¡'],
    entry: {
      ere: '',
      periode: 'Altérites',
      systeme: '',
      etage: '',
      color: '#E8D0A0',
      summary: "Altérites. Manteau d'altération et formations résiduelles.",
    },
  },
]

// Build a flat sorted list: longest prefix first for greedy matching
export const SORTED_RULES: ReadonlyArray<{ prefix: string; entry: GeologyEntry }> =
  PREFIX_RULES.flatMap((rule) =>
    rule.prefixes.map((prefix) => ({ prefix, entry: rule.entry }))
  ).sort((a, b) => b.prefix.length - a.prefix.length)

export function classifyNotation(notation: string): GeologyEntry {
  if (!notation) return FALLBACK

  // Normalize: extract content from parentheses, e.g. "(b2-r)LM" → "b2-r"
  let normalized = notation
  const parenMatch = notation.match(/^\(([^)]+)\)/)
  if (parenMatch) {
    normalized = parenMatch[1]!
  }
  // For ranges like "b2-r", keep first part "b2" for prefix matching
  const rangePart = normalized.split('-')[0]!
  const candidates = rangePart !== normalized ? [rangePart, normalized] : [normalized]

  for (const candidate of candidates) {
    for (const rule of SORTED_RULES) {
      if (candidate.startsWith(rule.prefix)) {
        return rule.entry
      }
    }
  }
  return FALLBACK
}

// Helpers: extract terms from description text (case-insensitive)

const LITHOLOGY = [
  'calcaire',
  'craie',
  'marne',
  'grès',
  'gres',
  'argile',
  'schiste',
  'gneiss',
  'granite',
  'basalte',
  'sable',
  'silex',
  'conglomérat',
  'conglomerat',
  'dolomie',
  'gaize',
  'falun',
  'siltite',
  'argilite',
  'grauwacke',
  'loess',
  'limon',
  'tuf',
  'travertin',
  'quartzite',
  'pelite',
  'pélite',
  'meulière',
  'meuliere',
  'lumachelle',
  'oolite',
  'tangue',
  'tourbe',
  'alluvion',
  'colluvion',
  'grèze',
  'greze',
  'cornéenne',
  'corneenne',
  'granodiorite',
  'ampélite',
  'ampelite',
  'diorite',
  'micaschiste',
  'migmatite',
  'phtanite',
  'radiolarite',
  'poudingue',
  'cinérite',
  'cinerite',
  'rhyolite',
  'andésite',
  'andesite',
  'dacite',
  'phonolite',
  'trachyte',
  'spilite',
  'ophite',
  'serpentinite',
  'éclogite',
  'eclogite',
  'mylonite',
  'brèche',
  'breche',
  'phyllade',
  'ardoise',
  'alterite',
  'altérite',
  'tonalite',
  'arkose',
  'leucogranite',
  'tillite',
  'trondhjemite',
  'microgranite',
  'gabbro',
  'stratovolcan',
  'flysch',
  'molasse',
]

export const LITHO_WIKI_SLUGS: Record<string, string> = {
  calcaire: 'Calcaire',
  craie: 'Craie_(roche)',
  marne: 'Marne_(géologie)',
  grès: 'Grès_(géologie)',
  gres: 'Grès_(géologie)',
  argile: 'Argile',
  schiste: 'Schiste',
  gneiss: 'Gneiss',
  granite: 'Granite',
  basalte: 'Basalte',
  sable: 'Sable',
  silex: 'Silex',
  conglomérat: 'Conglomérat_(géologie)',
  conglomerat: 'Conglomérat_(géologie)',
  dolomie: 'Dolomie',
  siltite: 'Siltite',
  argilite: 'Argilite',
  grauwacke: 'Grauwacke',
  loess: 'Lœss',
  limon: 'Limon_(sédiment)',
  tuf: 'Tuf_volcanique',
  travertin: 'Travertin',
  quartzite: 'Quartzite',
  pelite: 'Pélite',
  pélite: 'Pélite',
  meulière: 'Meulière',
  meuliere: 'Meulière',
  lumachelle: 'Lumachelle',
  oolite: 'Oolithe',
  tourbe: 'Tourbe',
  alluvion: 'Alluvion',
  granodiorite: 'Granodiorite',
  diorite: 'Diorite',
  micaschiste: 'Micaschiste',
  migmatite: 'Migmatite',
  radiolarite: 'Radiolarite',
  poudingue: 'Poudingue',
  rhyolite: 'Rhyolite',
  andésite: 'Andésite',
  andesite: 'Andésite',
  dacite: 'Dacite',
  phonolite: 'Phonolite',
  trachyte: 'Trachyte',
  serpentinite: 'Serpentinite',
  éclogite: 'Éclogite',
  eclogite: 'Éclogite',
  mylonite: 'Mylonite',
  brèche: 'Brèche_(géologie)',
  breche: 'Brèche_(géologie)',
  phyllade: 'Phyllade',
  ardoise: 'Ardoise',
  arkose: 'Arkose',
  tillite: 'Tillite',
  flysch: 'Flysch',
  molasse: 'Molasse_(géologie)',
}

const FOSSIL_WIKI_SLUGS: Record<string, string> = {
  ammonites: 'Ammonoidea',
  bélemnites: 'Bélemnite',
  échinodermes: 'Echinodermata',
  brachiopodes: 'Brachiopoda',
  bivalves: 'Bivalvia',
  gastéropodes: 'Gastropoda',
  rudistes: 'Rudiste',
  coraux: 'Corail',
  foraminifères: 'Foraminifère',
  trilobites: 'Trilobita',
  vertébrés: 'Vertébré',
  algues: 'Algue',
  microfossiles: 'Microfossile',
  annélides: 'Annelida',
}

function buildFossilTermWikiMap(): Record<string, string> {
  const map: Record<string, string> = {}
  for (const [group, terms] of Object.entries(FOSSIL_GROUPS)) {
    const slug = FOSSIL_WIKI_SLUGS[group]
    if (!slug) continue
    map[group] = slug
    for (const term of terms) {
      map[term] = slug
    }
  }
  return map
}

export const FOSSIL_TERM_WIKI_SLUGS: Record<string, string> = buildFossilTermWikiMap()

function extractTerms(text: string, terms: readonly string[]): string[] {
  if (!text) return []
  const lower = text.toLowerCase()
  return terms.filter((term) => lower.includes(term))
}

export type FossilGroups = Record<string, string[]>

export function extractFossils(...sources: string[]): FossilGroups {
  const text = sources.filter(Boolean).join(' ')
  if (!text) return {}
  const lower = text.normalize('NFC').toLowerCase()
  const out: FossilGroups = {}
  for (const [group, terms] of Object.entries(FOSSIL_GROUPS)) {
    const found: string[] = []
    for (const term of terms) {
      if (lower.includes(term) && !found.includes(term)) found.push(term)
    }
    const mapped = found.map((t) => FOSSIL_CANONICAL[t] ?? t)
    const deduped = [...new Set(mapped)]
    if (deduped.length > 0) out[group] = deduped
  }
  return out
}

export function extractLithology(...sources: string[]): string[] {
  return extractTerms(sources.filter(Boolean).join(' '), LITHOLOGY)
}

// Filters inter-formation bleeding: enriched fossils come from the whole
// BRGM sheet (all formations combined), not the clicked formation. Only keep
// a group if its stratigraphic interval (FOSSIL_AGE_RANGES) overlaps the
// formation's age. No known age for the formation (ageStartMa/ageEndMa
// absent) means nothing to compare against, so it's let through.
export function filterFossilsByAge(
  fossils: FossilGroups,
  ageStartMa?: number,
  ageEndMa?: number
): FossilGroups {
  if (ageStartMa === undefined || ageEndMa === undefined) return fossils
  const out: FossilGroups = {}
  for (const [group, terms] of Object.entries(fossils)) {
    const range = FOSSIL_AGE_RANGES[group]
    // Group with no known interval (e.g. 'genres', added elsewhere): let it through.
    if (!range) {
      out[group] = terms
      continue
    }
    const overlaps = Math.max(range.endMa, ageEndMa) <= Math.min(range.startMa, ageStartMa)
    if (overlaps) out[group] = terms
  }
  return out
}

export const METAMORPHISM_WIKI_SLUGS: Record<string, string> = {
  regional: 'Métamorphisme_régional',
  contact: 'Métamorphisme_de_contact',
  hydrothermal: 'Métamorphisme_hydrothermal',
  'haute pression': 'Métamorphisme_de_haute_pression',
  dynamique: 'Métamorphisme_dynamique',
  anatexie: 'Anatexie',
}

export const ERE_WIKI_SLUGS: Record<string, string> = {
  Mésozoïque: 'Mésozoïque',
  Cénozoïque: 'Cénozoïque',
  Paléozoïque: 'Paléozoïque',
  Précambrien: 'Précambrien',
}

export const PERIODE_WIKI_SLUGS: Record<string, string> = {
  Briovérien: 'Briovérien',
  Cambrien: 'Cambrien',
  Carbonifère: 'Carbonifère',
  Crétacé: 'Crétacé',
  Dévonien: 'Dévonien',
  Jurassique: 'Jurassique',
  Néogène: 'Néogène',
  Ordovicien: 'Ordovicien',
  Paléogène: 'Paléogène',
  Permien: 'Permien',
  Quaternaire: 'Quaternaire',
  Silurien: 'Silurien',
  Trias: 'Trias',
}

export const ETAGE_WIKI_SLUGS: Record<string, string> = {
  Albien: 'Albien',
  Aptien: 'Aptien',
  Bajocien: 'Bajocien',
  Barrémien: 'Barrémien',
  Bartonien: 'Bartonien',
  Callovien: 'Callovien',
  Campanien: 'Campanien',
  Cénomanien: 'Cénomanien',
  Coniacien: 'Coniacien',
  Hettangien: 'Hettangien',
  Kimméridgien: 'Kimméridgien',
  Lutétien: 'Lutétien',
  Maastrichtien: 'Maastrichtien',
  Oxfordien: 'Oxfordien',
  Pliensbachien: 'Pliensbachien',
  Priabonien: 'Priabonien',
  Santonien: 'Santonien',
  Sinémurien: 'Sinémurien',
  Tithonien: 'Tithonien',
  Toarcien: 'Toarcien',
  Turonien: 'Turonien',
  Valanginien: 'Valanginien',
  Yprésien: 'Yprésien',
}
