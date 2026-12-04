import type { Config } from '@netlify/edge-functions'

export { default } from '../../server/netlify.ts'

export const config: Config = {
    path: '/api/*',
    excludedPath: '/api/session',
}
