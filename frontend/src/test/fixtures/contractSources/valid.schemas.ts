import { z } from 'zod'

export const validSchema = z.object({ name: z.string() }) satisfies z.ZodType<{ name: string }>
