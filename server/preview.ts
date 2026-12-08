import { sign, verify } from 'hono/jwt'
import type { Env } from '#types/server'
import { deriveKey } from './session.ts'

const PREVIEW_TTL_SECONDS = 60 * 60 * 24 * 7

export const createPreviewTokens = (env: Env) => {
    const key = deriveKey(env, 'preview')
    return {
        issue: async (id: number) =>
            sign({ id, exp: Math.floor(Date.now() / 1000) + PREVIEW_TTL_SECONDS }, await key),
        read: async (token: string) => {
            const payload = await verify(token, await key, 'HS256').catch(() => null)
            return typeof payload?.id === 'number' && typeof payload.exp === 'number'
                ? payload.id
                : null
        },
    }
}

export type PreviewTokens = ReturnType<typeof createPreviewTokens>
