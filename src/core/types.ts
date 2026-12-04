export type MapMode = 'national' | 'local'

export type Tab = 'vue' | 'feuilles' | 'reglages' | 'fiche'

export interface Isolation {
  readonly prop: 'AGE_UNIT' | 'NOTATION' | 'ROCK_TYPE'
  readonly value: string
}

export type IsolationDim = 'estompe' | 'invisible'

export interface AppState {
  readonly tab: Tab
  readonly isolated: Isolation | null
  readonly isolationDim: IsolationDim
  readonly mode: MapMode
  readonly regionId: string
  readonly layers: Readonly<Record<string, boolean>>
  readonly detailOpen: boolean
  readonly pupitreOpen: boolean
  readonly loading: boolean
}
