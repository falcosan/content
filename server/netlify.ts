import type { AppType } from '#types/api'
import { createApp } from './app.ts'
import { readEnv } from './env.ts'

let app: AppType | undefined

export default (request: Request) =>
    (app ??= createApp(readEnv(Netlify.env.toObject()))).fetch(request)
