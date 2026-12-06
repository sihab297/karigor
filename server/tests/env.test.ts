import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env';

const required = { MONGODB_URI: 'mongodb://localhost/karigor', JWT_SECRET: 'x'.repeat(32) };

describe('loadEnv', () => {
  it('drops a trailing slash from CLIENT_URL so CORS matches the browser origin', () => {
    const env = loadEnv({ ...required, CLIENT_URL: 'https://karigor.vercel.app/' });

    expect(env.CLIENT_URL).toBe('https://karigor.vercel.app');
  });

  it('keeps a CLIENT_URL that has no trailing slash', () => {
    const env = loadEnv({ ...required, CLIENT_URL: 'https://karigor.vercel.app' });

    expect(env.CLIENT_URL).toBe('https://karigor.vercel.app');
  });

  it('explains which value is missing', () => {
    expect(() => loadEnv({})).toThrow(/MONGODB_URI is missing/);
  });
});
