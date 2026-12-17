// Single import point for the backend client, so components never import
// a concrete client directly.
export { streamQuery, fetchEntitySubgraph, searchEntities, healthCheck } from './client'
