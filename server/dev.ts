import { createApp } from './app.ts'
import { readEnv } from './env.ts'

export const app = createApp(readEnv(process.env))
