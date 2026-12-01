/** Server-only: uploaded operator credentials stay in the existing service-only Vault. */
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { PaymentsUnavailable } from './kashier.server';

export async function googlePlayConfiguration() {
  let raw = process.env['GOOGLE_PLAY_SERVICE_ACCOUNT'];
  if (!raw) {
    const { data, error } = await supabaseAdmin.rpc('read_runtime_credential', {
      p_name: 'CEYO_GOOGLE_PLAY_SERVICE_ACCOUNT',
    });
    if (error) throw new PaymentsUnavailable('Google Play credential storage is unavailable');
    if (typeof data === 'string') raw = data;
  }
  if (!raw) throw new PaymentsUnavailable('Google Play billing is not configured');
  return { raw, pkg: process.env['GOOGLE_PLAY_PACKAGE_NAME'] || 'si.ceyo.app' };
}