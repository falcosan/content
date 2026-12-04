import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { csrf } from 'hono/csrf'
import { secureHeaders } from 'hono/secure-headers'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import type { Env } from '#types/server'
import { assetRoutes } from './routes/assets.ts'
import { folderRoutes } from './routes/folders.ts'
import { schemaRoutes } from './routes/schema.ts'
import { previewRoutes, storyRoutes } from './routes/stories.ts'
import { createPreviewTokens } from './preview.ts'
import { createSession } from './session.ts'
import { createStoryblok, StoryblokError } from './storyblok.ts'

const FORWARDED_STATUSES = new Set([404, 409, 422, 429])

const upstreamStatus = (status: number): ContentfulStatusCode =>
    FORWARDED_STATUSES.has(status) ? (status as ContentfulStatusCode) : 502

export const createApp = (env: Env, fetch: typeof globalThis.fetch = globalThis.fetch) => {
    const storyblok = createStoryblok({
        apiUrl: env.STORY_API_URL,
        cdnUrl: env.STORY_CDN_URL,
        spaceId: env.STORY_ID_SPACE,
        token: env.STORY_OAUTH_TOKEN,
        fetch,
    })

    const session = createSession(env)

    const previews = createPreviewTokens(env)

    const app = new Hono({ getPath: (request) => new URL(request.url).pathname })
        .basePath('/api')
        .use(secureHeaders())
        .use(csrf())
        .route('/session', session.routes)
        .route('/preview', previewRoutes(storyblok, env.STORY_DOMAIN_PRO, previews))
        .use(session.requireSession)
        .route('/stories', storyRoutes(storyblok, env.STORY_DOMAIN_PRO, previews))
        .route('/assets', assetRoutes(storyblok))
        .route('/folders', folderRoutes(storyblok))
        .route('/schema', schemaRoutes(storyblok))

    app.notFound((c) => c.json({ error: 'Not found' }, 404))

    app.onError((error, c) => {
        if (error instanceof HTTPException) {
            return c.json({ error: error.message || 'Request rejected' }, error.status)
        }
        if (error instanceof StoryblokError) {
            return c.json({ error: error.message }, upstreamStatus(error.status))
        }
        console.error(error)
        return c.json({ error: 'Unexpected server error' }, 500)
    })

    return app
}
