import { afterEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { rpc } }));
vi.mock('./kashier.server', () => ({ PaymentsUnavailable: class extends Error {} }));
import { googlePlayConfiguration } from './playCredentials.server';

afterEach(() => { vi.unstubAllEnvs(); rpc.mockReset(); });

describe('Google Play hosting configuration', () => {
  it('reads the service-only Vault credential when the new host has no Play environment secret', async () => {
    vi.stubEnv('GOOGLE_PLAY_SERVICE_ACCOUNT', '');
    vi.stubEnv('GOOGLE_PLAY_PACKAGE_NAME', '');
    rpc.mockResolvedValue({ data: '{"test":"credential"}', error: null });
    const config = await googlePlayConfiguration();
    expect(config.pkg).toBe('si.ceyo.app');
    expect(config.raw).toBe('{"test":"credential"}');
    expect(rpc).toHaveBeenCalledWith('read_runtime_credential', { p_name: 'CEYO_GOOGLE_PLAY_SERVICE_ACCOUNT' });
  });

  it('preserves existing environment configuration without reading the Vault', async () => {
    vi.stubEnv('GOOGLE_PLAY_SERVICE_ACCOUNT', 'existing-test-credential');
    vi.stubEnv('GOOGLE_PLAY_PACKAGE_NAME', 'si.ceyo.app');
    expect(await googlePlayConfiguration()).toEqual({ raw: 'existing-test-credential', pkg: 'si.ceyo.app' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('does not continue when credential access fails', async () => {
    vi.stubEnv('GOOGLE_PLAY_SERVICE_ACCOUNT', '');
    rpc.mockResolvedValue({ data: null, error: { message: 'Denied' } });
    await expect(googlePlayConfiguration()).rejects.toThrow('Google Play credential storage is unavailable');
  });
});