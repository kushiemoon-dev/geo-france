export type MapMode = 'national' | 'local'

export type Tab = 'vue' | 'feuilles' | 'reglages' | 'fiche'

export interface Isolation {
  readonly prop: 'AGE_UNIT' | 'NOTATION'
  readonly value: string
}

export interface AppState {
  readonly tab: Tab
  readonly isolated: Isolation | null
  readonly mode: MapMode
  readonly regionId: string
  readonly layers: Readonly<Record<string, boolean>>
  readonly detailOpen: boolean
  readonly loading: boolean
}
