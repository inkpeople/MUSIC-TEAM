import type { SupabaseClient } from '@supabase/supabase-js';

export type BandDataKey =
  | 'mt-group' | 'mt-ideas' | 'mt-goals' | 'mt-rehearsals'
  | 'mt-songs' | 'mt-setlist' | 'mt-audio-items' | 'mt-concerts'
  | 'mt-team-tasks';

export type PersonalDataKey = 'mt-notes' | 'mt-member-tasks' | 'mt-ai-chat';

export function getCloudClientId(): string {
  const key = 'music-team-cloud-client-id';
  try {
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : 'mt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
      sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'mt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  }
}

export async function saveBandField(
  client: SupabaseClient,
  bandId: string,
  clientId: string,
  key: BandDataKey,
  value: unknown,
): Promise<void> {
  const { error } = await client.rpc('music_team_merge_band_data', {
    p_band_id: bandId,
    p_patch: { [key]: value },
    p_client_id: clientId,
  });
  if (error) throw error;
}

export async function savePersonalField(
  client: SupabaseClient,
  userId: string,
  clientId: string,
  key: PersonalDataKey,
  value: unknown,
): Promise<void> {
  const { error } = await client.rpc('music_team_merge_user_data', {
    p_user_id: userId,
    p_patch: { [key]: value },
    p_client_id: clientId,
  });
  if (error) throw error;
}
