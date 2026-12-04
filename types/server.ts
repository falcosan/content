import type { z } from 'zod'
import type { envSchema } from '../server/env.ts'

export type Env = z.infer<typeof envSchema>
