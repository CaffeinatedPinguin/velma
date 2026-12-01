import { z } from 'zod'

export const invalidSchema = z.object({ name: z.string() })
