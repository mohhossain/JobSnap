import { z } from 'zod';

const envFields = new Set([
  'appEnv',
  'apiUrl',
  'supabaseUrl',
  'supabasePublishableKey',
  'supabaseSecretKey',
  'r2AccountId',
  'r2AccessKeyId',
  'r2SecretAccessKey',
  'r2Bucket',
]);

function emptyToUndefined(value: unknown): unknown {
  return typeof value === 'string' && value.trim() === '' ? undefined : value;
}

const optionalString = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1).max(8192).optional(),
);

export const appEnvSchema = z.enum(['development', 'test', 'production']);
export type AppEnv = z.infer<typeof appEnvSchema>;

// Decode a bounded legacy-key payload without browser atob or Node Buffer.
// This is configuration inspection only, never signature/authentication logic.
function decodeBase64Url(payload: string): string {
  if (payload.length % 4 === 1) throw new Error('Invalid encoding');
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let bits = 0;
  let buffer = 0;
  let escaped = '';
  for (const character of payload) {
    const value = alphabet.indexOf(character);
    if (value < 0) throw new Error('Invalid encoding');
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      escaped += `%${((buffer >> bits) & 255).toString(16).padStart(2, '0')}`;
      buffer &= (1 << bits) - 1;
    }
  }
  if (buffer !== 0) throw new Error('Invalid encoding');
  return decodeURIComponent(escaped);
}

/**
 * Reads the legacy role only to catch accidental configuration mistakes.
 * This does not authenticate a JWT or establish trust in its signature.
 */
function legacyKeyRole(key: string): unknown {
  const parts = key.split('.');
  const payload = parts[1];
  if (
    parts.length !== 3 ||
    payload === undefined ||
    parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))
  ) {
    return undefined;
  }

  try {
    const decoded: unknown = JSON.parse(decodeBase64Url(payload));
    return typeof decoded === 'object' && decoded !== null && 'role' in decoded
      ? decoded.role
      : undefined;
  } catch {
    return undefined;
  }
}

function isPublicSupabaseKey(key: string): boolean {
  return /^sb_publishable_[A-Za-z0-9_-]+$/.test(key) || legacyKeyRole(key) === 'anon';
}

function isSecretSupabaseKey(key: string): boolean {
  return /^sb_secret_[A-Za-z0-9_-]+$/.test(key) || legacyKeyRole(key) === 'service_role';
}

function isLocalHostname(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '::1' ||
    /^f[cd][a-f\d]{2}:/i.test(host) ||
    /^fe[89ab][a-f\d]:/i.test(host)
  ) {
    return true;
  }

  const octets = host.split('.').map(Number);
  if (
    octets.length !== 4 ||
    octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)
  ) {
    return false;
  }
  const [first, second] = octets;
  return (
    first === 127 ||
    first === 10 ||
    (first === 192 && second === 168) ||
    (first === 172 && second !== undefined && second >= 16 && second <= 31)
  );
}

function isSafeEndpoint(value: string, appEnv: AppEnv): boolean {
  try {
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash) return false;
    if (url.protocol === 'https:') return true;
    return appEnv !== 'production' && url.protocol === 'http:' && isLocalHostname(url.hostname);
  } catch {
    return false;
  }
}

const publicShape = {
  appEnv: z.preprocess(emptyToUndefined, appEnvSchema.default('development')),
  apiUrl: optionalString,
  supabaseUrl: optionalString,
  supabasePublishableKey: optionalString.refine(
    (value) => value === undefined || isPublicSupabaseKey(value),
    'Expected a publishable key or legacy anon key',
  ),
};

type PublicShape = z.infer<z.ZodObject<typeof publicShape>>;

function checkPublicConfig(config: PublicShape, context: z.RefinementCtx): void {
  for (const field of ['apiUrl', 'supabaseUrl'] as const) {
    const value = config[field];
    if (value !== undefined && !isSafeEndpoint(value, config.appEnv)) {
      context.addIssue({
        code: 'custom',
        path: [field],
        message: 'Expected HTTPS, or a local HTTP endpoint outside production',
      });
    }
  }

  if ((config.supabaseUrl === undefined) !== (config.supabasePublishableKey === undefined)) {
    context.addIssue({
      code: 'custom',
      path: [config.supabaseUrl === undefined ? 'supabaseUrl' : 'supabasePublishableKey'],
      message: 'Supabase URL and publishable key must be configured together',
    });
  }
}

/** Use parsePublicEnv at application boundaries for value-free error messages. */
export const publicEnvSchema = z.strictObject(publicShape).superRefine(checkPublicConfig);

export type PublicEnv = z.infer<typeof publicEnvSchema>;

const r2Fields = ['r2AccountId', 'r2AccessKeyId', 'r2SecretAccessKey', 'r2Bucket'] as const;

/** Use parseServerEnv in server-only modules; never serialize this result. */
export const serverEnvSchema = z
  .strictObject({
    ...publicShape,
    supabaseSecretKey: optionalString.refine(
      (value) => value === undefined || isSecretSupabaseKey(value),
      'Expected a secret key or legacy service-role key',
    ),
    r2AccountId: optionalString.refine(
      (value) => value === undefined || /^[a-f\d]{32}$/i.test(value),
      'Expected a Cloudflare account identifier',
    ),
    r2AccessKeyId: optionalString,
    r2SecretAccessKey: optionalString,
    r2Bucket: optionalString.refine(
      (value) => value === undefined || /^[a-z\d][a-z\d-]{1,61}[a-z\d]$/.test(value),
      'Expected a valid R2 bucket name',
    ),
  })
  .superRefine((config, context) => {
    checkPublicConfig(config, context);

    if (
      config.supabaseSecretKey !== undefined &&
      (config.supabaseUrl === undefined || config.supabasePublishableKey === undefined)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['supabaseSecretKey'],
        message: 'Server Supabase access requires public Supabase configuration',
      });
    }

    if (r2Fields.some((field) => config[field] !== undefined)) {
      for (const field of r2Fields) {
        if (config[field] === undefined) {
          context.addIssue({
            code: 'custom',
            path: [field],
            message: 'R2 configuration must be complete or entirely absent',
          });
        }
      }
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Contains only allowlisted field names; no Zod issues, input, or cause. */
export class EnvironmentValidationError extends Error {
  readonly fields: readonly string[];

  constructor(fields: readonly string[]) {
    const safeFields = [...new Set(fields.filter((field) => envFields.has(field)))];
    if (safeFields.length === 0) safeFields.push('configuration');
    super(`Invalid environment configuration: ${safeFields.join(', ')}.`);
    this.name = 'EnvironmentValidationError';
    this.fields = Object.freeze(safeFields);
  }
}

function parseEnvironment<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  throw new EnvironmentValidationError(
    result.error.issues.flatMap((issue) => {
      const field = issue.path[0];
      return typeof field === 'string' ? [field] : [];
    }),
  );
}

/** Map only explicit public variables here; never pass the whole process.env. */
export function parsePublicEnv(input: unknown): PublicEnv {
  return parseEnvironment(publicEnvSchema, input);
}

/** The caller must enforce its platform's server-only import boundary. */
export function parseServerEnv(input: unknown): ServerEnv {
  return parseEnvironment(serverEnvSchema, input);
}
