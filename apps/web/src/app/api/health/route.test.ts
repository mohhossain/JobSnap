import { describe, expect, it } from 'vitest';
import { GET } from './route';

describe('liveness endpoint', () => {
  it('returns only liveness information and disables caching', async () => {
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ status: 'ok', scope: 'application', phase: 0 });
  });
});
