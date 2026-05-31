import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().default(5432),
  DB_NAME: z.string().default('event_driven_api'),
  DB_USER: z.string().default('postgres'),
  DB_PASSWORD: z.string(),
  DB_POOL_MAX: z.coerce.number().default(20),
  JWT_SECRET: z.string().min(16),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().default(100),
  WEBHOOK_TIMEOUT_MS: z.coerce.number().default(5_000),
  WEBHOOK_MAX_RETRIES: z.coerce.number().default(4),
  WEBHOOK_BASE_DELAY_MS: z.coerce.number().default(500),
  LOG_LEVEL: z.string().default('info'),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:\n', parsed.error.format());
  process.exit(1);
}

const e = parsed.data;

export const config = {
  nodeEnv: e.NODE_ENV,
  port: e.PORT,
  db: {
    host: e.DB_HOST,
    port: e.DB_PORT,
    name: e.DB_NAME,
    user: e.DB_USER,
    password: e.DB_PASSWORD,
    poolMax: e.DB_POOL_MAX,
  },
  jwtSecret: e.JWT_SECRET,
  rateLimit: { windowMs: e.RATE_LIMIT_WINDOW_MS, max: e.RATE_LIMIT_MAX },
  webhook: {
    timeoutMs: e.WEBHOOK_TIMEOUT_MS,
    maxRetries: e.WEBHOOK_MAX_RETRIES,
    baseDelayMs: e.WEBHOOK_BASE_DELAY_MS,
  },
  logLevel: e.LOG_LEVEL,
} as const;
