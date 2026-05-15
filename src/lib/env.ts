import { z } from 'zod';

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().default('redis://localhost:6379'),

  // NextAuth
  AUTH_SECRET: z.string().min(1),
  AUTH_URL: z.string().url().optional(),
  MOCK_ZALO: z.enum(['true', 'false']).default('false').transform(v => v === 'true'),

  // Zalo Worker config
  DAILY_LIMIT_PER_ACCOUNT: z.coerce.number().default(50),
  MIN_DELAY_BETWEEN_MESSAGES: z.coerce.number().default(3000),
  ENCRYPTION_KEY: z.string().length(32, 'Encryption key must be exactly 32 characters for AES-256'),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('❌ Invalid environment variables:', _env.error.format());
  throw new Error('Invalid environment variables');
}

export const env = _env.data;
