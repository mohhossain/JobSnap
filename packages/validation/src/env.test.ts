import { describe, expect, it, vi } from 'vitest';

import { EnvironmentValidationError, parsePublicEnv, parseServerEnv } from './env';

const publicSupabase = {
  supabaseUrl: 'https://example.supabase.co',
  supabasePublishableKey: 'sb_publishable_example_for_tests_only',
};

const r2Config = {
  r2AccountId: 'a'.repeat(32),
  r2AccessKeyId: 'example_access_key_for_tests_only',
  r2SecretAccessKey: 'example_secret_for_tests_only',
  r2Bucket: 'example-test-bucket',
};

function legacyKey(role: string): string {
  const encode = (value: object): string =>
    btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ role })}.testsignature`;
}

describe('public environment', () => {
  it('inspects legacy keys without browser or Node runtime polyfills', () => {
    const key = legacyKey('anon');
    vi.stubGlobal('atob', undefined);
    try {
      expect(
        parsePublicEnv({ ...publicSupabase, supabasePublishableKey: key }).supabasePublishableKey,
      ).toBe(key);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejects oversized configuration values', () => {
    expect(() => parsePublicEnv({ apiUrl: `https://example.test/${'a'.repeat(8192)}` })).toThrow(
      EnvironmentValidationError,
    );
  });

  it('permits an unconfigured Phase 0 starter and defaults to development', () => {
    expect(parsePublicEnv({})).toEqual({ appEnv: 'development' });
    expect(parseServerEnv({})).toEqual({ appEnv: 'development' });
    expect(parsePublicEnv({ appEnv: 'production' })).toEqual({
      appEnv: 'production',
    });
  });

  it('treats empty template values as absent', () => {
    expect(
      parseServerEnv({
        appEnv: '',
        apiUrl: '  ',
        supabaseUrl: '',
        supabasePublishableKey: '',
        supabaseSecretKey: '',
        r2AccountId: '',
        r2AccessKeyId: '',
        r2SecretAccessKey: '',
        r2Bucket: '',
      }),
    ).toMatchObject({ appEnv: 'development' });
  });

  it.each([
    { supabaseUrl: publicSupabase.supabaseUrl },
    { supabasePublishableKey: publicSupabase.supabasePublishableKey },
  ])('rejects partial Supabase configuration: %o', (input) => {
    expect(() => parsePublicEnv(input)).toThrow(EnvironmentValidationError);
  });

  it('accepts complete publishable and legacy anon key configuration', () => {
    expect(parsePublicEnv(publicSupabase)).toMatchObject(publicSupabase);
    expect(
      parsePublicEnv({
        ...publicSupabase,
        supabasePublishableKey: legacyKey('anon'),
      }).supabasePublishableKey,
    ).toBe(legacyKey('anon'));
  });

  it.each([
    'sb_secret_example_for_tests_only',
    legacyKey('service_role'),
    legacyKey('authenticated'),
    'a.malformed.jwt',
    'unrecognized_opaque_key',
  ])('rejects privileged or unsupported public keys', (key) => {
    expect(() => parsePublicEnv({ ...publicSupabase, supabasePublishableKey: key })).toThrow(
      EnvironmentValidationError,
    );
  });

  it.each([
    'http://localhost:3000',
    'http://127.0.0.1:54321',
    'http://10.0.2.2:3000',
    'http://192.168.1.50:3000',
    'http://172.16.0.2:3000',
    'http://[::1]:3000',
    'http://[fd00::1]:3000',
  ])('permits local development endpoints: %s', (apiUrl) => {
    expect(parsePublicEnv({ apiUrl }).apiUrl).toBe(apiUrl);
    expect(() => parsePublicEnv({ appEnv: 'production', apiUrl })).toThrow(
      EnvironmentValidationError,
    );
  });

  it.each([
    'http://example.com',
    'http://172.32.0.2',
    'http://localhost.example.com',
    'ftp://localhost/file',
    'javascript:alert(1)',
    'data:text/plain,hello',
    'not-a-url',
    'https://user:secret@example.com',
    'https://example.com?token=secret',
    'https://example.com#secret',
  ])('rejects unsafe endpoints: %s', (apiUrl) => {
    expect(() => parsePublicEnv({ apiUrl })).toThrow(EnvironmentValidationError);
  });

  it('enforces the same URL rules for Supabase', () => {
    expect(() => parsePublicEnv({ ...publicSupabase, supabaseUrl: 'ftp://example.com' })).toThrow(
      EnvironmentValidationError,
    );
    expect(() =>
      parsePublicEnv({
        ...publicSupabase,
        appEnv: 'production',
        supabaseUrl: 'http://localhost:54321',
      }),
    ).toThrow(EnvironmentValidationError);
  });

  it('rejects misspelled environments and unexpected server fields', () => {
    expect(() => parsePublicEnv({ appEnv: 'prod' })).toThrow(EnvironmentValidationError);
    expect(() => parsePublicEnv({ ...publicSupabase, ...r2Config })).toThrow(
      EnvironmentValidationError,
    );
  });
});

describe('server environment', () => {
  it('requires public Supabase configuration when a secret key is present', () => {
    expect(() => parseServerEnv({ supabaseSecretKey: 'sb_secret_example_for_tests_only' })).toThrow(
      EnvironmentValidationError,
    );
    expect(
      parseServerEnv({
        ...publicSupabase,
        supabaseSecretKey: 'sb_secret_example_for_tests_only',
      }).supabaseSecretKey,
    ).toBe('sb_secret_example_for_tests_only');
  });

  it('accepts a legacy service-role key only in server configuration', () => {
    expect(
      parseServerEnv({
        ...publicSupabase,
        supabaseSecretKey: legacyKey('service_role'),
      }).supabaseSecretKey,
    ).toBe(legacyKey('service_role'));
    expect(() =>
      parseServerEnv({
        ...publicSupabase,
        supabaseSecretKey: publicSupabase.supabasePublishableKey,
      }),
    ).toThrow(EnvironmentValidationError);
  });

  it('accepts a complete optional R2 group without requiring Supabase', () => {
    expect(parseServerEnv(r2Config)).toMatchObject(r2Config);
  });

  it.each(Object.keys(r2Config))('rejects an R2 group missing %s', (field) => {
    const partial: Record<string, string> = { ...r2Config };
    delete partial[field];
    expect(() => parseServerEnv(partial)).toThrow(EnvironmentValidationError);
  });

  it.each(['-invalid', 'INVALID', 'bucket.with.dots', 'ab', 'a'.repeat(64)])(
    'rejects invalid R2 bucket names: %s',
    (r2Bucket) => {
      expect(() => parseServerEnv({ ...r2Config, r2Bucket })).toThrow(EnvironmentValidationError);
    },
  );

  it('rejects invalid R2 account identifiers', () => {
    expect(() => parseServerEnv({ ...r2Config, r2AccountId: 'not-an-account-id' })).toThrow(
      EnvironmentValidationError,
    );
  });
});

describe('safe configuration errors', () => {
  it('exposes only field names without values, raw issues, or causes', () => {
    const secret = 'sensitive-value-never-print-this';
    try {
      parseServerEnv({
        appEnv: secret,
        apiUrl: `https://user:${secret}@example.com`,
        supabaseSecretKey: secret,
        r2SecretAccessKey: secret,
      });
      expect.fail('Expected environment validation to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(EnvironmentValidationError);
      if (!(error instanceof EnvironmentValidationError)) throw error;
      expect(error.message).not.toContain(secret);
      expect(error.stack).not.toContain(secret);
      expect(JSON.stringify(error)).not.toContain(secret);
      expect(error).not.toHaveProperty('cause');
      expect(error).not.toHaveProperty('issues');
      expect(error.fields).toContain('appEnv');
    }
  });

  it('does not echo unknown property names', () => {
    const secret = 'secret-accidentally-used-as-a-property-name';
    expect(() => parsePublicEnv({ [secret]: 'ignored-value' })).toThrow(
      'Invalid environment configuration: configuration.',
    );
  });

  it.each([null, undefined, 123, ['unexpected'], 'sensitive-input'])(
    'rejects invalid root input without echoing it',
    (input) => {
      expect(() => parsePublicEnv(input)).toThrow(
        'Invalid environment configuration: configuration.',
      );
    },
  );
});
