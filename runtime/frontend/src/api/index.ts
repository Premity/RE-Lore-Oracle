// Picks the backend at build time. `VITE_DEMO=true` swaps the live FastAPI
// client for the static replay client used by the GitHub Pages build; both
// expose the same functions, so components never know the difference.
import * as live from './client'
import * as demo from './demo/client'

export const IS_DEMO = import.meta.env.VITE_DEMO === 'true'

const api = IS_DEMO ? demo : live

export const streamQuery = api.streamQuery
export const fetchEntitySubgraph = api.fetchEntitySubgraph
export const fetchEntityRecord = api.fetchEntityRecord
export const searchEntities = api.searchEntities
export const healthCheck = api.healthCheck

export { listDemoQueries } from './demo/client'
