import type { AppState } from './types'

type Listener = (state: AppState) => void

const initialState: AppState = {
  tab: 'vue',
  isolated: null,
  isolationDim: 'estompe',
  mode: 'national',
  regionId: 'france',
  layers: {
    'geology-fill': true,
    'geology-highlight': true,
    'geology-outline': true,
    'formation-labels': false,
    'faults-major': true,
    'faults-minor': true,
    'dip-points': true,
    'dip-labels': true,
    surcharge: true,
    sheets: true,
  },
  detailOpen: false,
  pupitreOpen: false,
  loading: false,
}

let state: AppState = { ...initialState }
const listeners = new Set<Listener>()

export const store = {
  getState(): AppState {
    return state
  },

  setState(partial: Partial<AppState>): void {
    state = { ...state, ...partial }
    listeners.forEach((fn) => fn(state))
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
