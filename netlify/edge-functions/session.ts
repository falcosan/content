import type { Config } from '@netlify/edge-functions'

export { default } from '../../server/netlify.ts'

export const config: Config = {
    path: '/api/session',
    rateLimit: {
        windowSize: 60,
        windowLimit: 20,
        aggregateBy: ['ip', 'domain'],
    },
}
