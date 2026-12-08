import type { Config } from '@netlify/edge-functions'
import handler from '../../server/netlify.ts'

export default (request: Request) =>
    new URL(request.url).pathname === '/api/session'
        ? Response.json({ error: 'Not found' }, { status: 404 })
        : handler(request)

export const config: Config = {
    path: '/api/*',
    excludedPath: '/api/session',
}
