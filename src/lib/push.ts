import { api } from './api';

/**
 * Ask the server to alert someone about something the signed-in person just did
 * (kinds: message, match, invite_accepted, family_joined, family_suggested).
 * The database checks it really happened. Never waits and never fails the action that caused it.
 */
export function sendPush(kind: string, to: string | null | undefined) {
  if (!to) return;
  api('/api/push', { method: 'POST', auth: true, body: { kind, to } }).catch(() => {});
}
