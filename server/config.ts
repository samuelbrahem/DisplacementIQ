import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string(),
  ANTHROPIC_API_KEY: z.string().optional().default(''),
  JSEARCH_API_KEY: z.string().optional().default(''),
  ADZUNA_APP_ID: z.string().optional().default(''),
  ADZUNA_APP_KEY: z.string().optional().default(''),
  PORT: z.coerce.number().optional().default(3001),
  NODE_ENV: z.string().optional().default('development'),
});

export const env = schema.parse(process.env);
