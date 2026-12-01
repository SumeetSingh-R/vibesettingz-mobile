// Testing screens in a browser without real accounts.
//
//   EXPO_PUBLIC_STANDIN=1 npx expo start --web
//
// With that set, every request the app makes (sign-in, the database, the website's /api) is answered
// in the page by the same stand-in backend the website's clickable prototype uses, with its sample
// people. Place search is the one exception: it is passed on to EXPO_PUBLIC_API_URL, because the list
// of the world's towns is not copied into this repository.
//
// This file is only ever part of the browser build. A phone build uses standin.ts, which does nothing.
import { answer, sessionFor } from '@/shared/web/src/demo/backend.js';
import { on, uploads } from '@/shared/web/src/demo/bus.js';

const active = process.env.EXPO_PUBLIC_STANDIN === '1' && typeof window !== 'undefined';

if (active) {
  const real = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (/\/api\/places\b/.test(url)) return real(input, init);
    return (await answer(input, init)) ?? real(input, init);
  };
}

/** Stand-ins for the three parts of the database client that are not plain requests: the live socket, photo storage, and a way for a test to sign in as a sample person. */
export function patchClient(client: any) {
  if (!active) return;
  const channels = new Set<any>();
  const fits = (filter: string | undefined, row: any) => { if (!filter) return true; const [column, rest] = filter.split('=eq.'); return String(row?.[column]) === rest; };
  client.channel = (name: string) => {
    const channel = {
      name, state: 'closed', binds: [] as any[],
      on(type: string, filter: any, cb: any) { this.binds.push({ type, filter, cb }); return this; },
      subscribe(cb?: (status: string) => void) { this.state = 'joined'; channels.add(this); setTimeout(() => cb?.('SUBSCRIBED'), 0); return this; },
      send() { return Promise.resolve('ok'); },
      unsubscribe() { channels.delete(this); this.state = 'closed'; return Promise.resolve('ok'); },
    };
    return channel;
  };
  client.removeChannel = async (channel: any) => { channels.delete(channel); return 'ok'; };
  client.realtime.setAuth = async () => {};
  on((event: any) => {
    for (const channel of [...channels]) {
      for (const bind of channel.binds) {
        if (event.kind === 'pg' && bind.type === 'postgres_changes' && bind.filter.table === event.table && (bind.filter.event === '*' || bind.filter.event === event.type) && fits(bind.filter.filter, event.new)) {
          bind.cb({ eventType: event.type, new: { ...event.new }, old: {} });
        } else if (event.kind === 'broadcast' && bind.type === 'broadcast' && channel.name === event.topic && bind.filter.event === event.event) {
          bind.cb({ event: event.event, payload: event.payload });
        }
      }
    }
  });
  const storage = {
    from: () => ({
      upload: async (path: string, blob: Blob) => { uploads.set(path, URL.createObjectURL(blob)); return { data: { path }, error: null }; },
      remove: async (paths: string[]) => { for (const path of paths) uploads.delete(path); return { data: [], error: null }; },
      createSignedUrls: async (paths: string[]) => ({ data: paths.map((path) => ({ path, signedUrl: uploads.get(path) ?? null, error: uploads.has(path) ? null : 'not found' })), error: null }),
    }),
  };
  Object.defineProperty(client, 'storage', { get: () => storage });
  // A test signs in as a sample person with: await window.standin.signInAs('u')
  (window as any).standin = {
    signInAs: async (userId: string) => { const s = sessionFor(userId); const { error } = await client.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token }); if (error) throw error; },
    signOut: () => client.auth.signOut({ scope: 'local' }),
  };
}
