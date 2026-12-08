import { afterEach, describe, expect, it, vi } from 'vitest'
import api from '../../netlify/edge-functions/api'
import { testEnv } from './fakes'

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('api edge function', () => {
    it('leaves sign in to the rate limited function, whatever the path spelling', async () => {
        vi.stubGlobal('Netlify', {
            env: {
                toObject: () =>
                    Object.fromEntries(
                        Object.entries(testEnv).map(([key, value]) => [key, String(value)])
                    ),
            },
        })
        const login = await api(
            new Request('https://editor.test/api/./session', { method: 'POST' })
        )
        expect(login.status).toBe(404)
        expect((await api(new Request('https://editor.test/api/stories'))).status).toBe(401)
    })
})
