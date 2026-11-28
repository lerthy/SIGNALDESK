import { HttpError } from '../../middleware/errors.js';
import type { Discussion } from '../../types/discussion.js';

/** Finds live public posts. Results are shown to the user and never stored. */
export interface LiveSearch {
  search(query: string): Promise<Discussion[]>;
}

// shortcut: one shared account, one cached session in memory. Fine for a single Render instance, use a token store if the API is scaled out.
const BASE_URL = 'https://bsky.social/xrpc';
const RESULT_LIMIT = 25;
const TIMEOUT_MS = 8000;

interface BlueskyPost {
  uri: string;
  author: { handle: string };
  record: { text?: string; createdAt?: string; tags?: string[] };
}

/** "at://did:plc:x/app.bsky.feed.post/3kabc" + handle -> the public bsky.app link. */
function toPublicUrl(uri: string, handle: string): string {
  return `https://bsky.app/profile/${handle}/post/${uri.split('/').pop()}`;
}

/**
 * Only the post text, date, hashtags and a public link are kept. Author names and avatars are
 * dropped on purpose: SignalDesk looks at topics, never at people.
 */
function toDiscussion(post: BlueskyPost): Discussion | null {
  const { text, createdAt, tags } = post.record;
  if (!text || !createdAt) return null;
  return {
    id: post.uri,
    source: 'Bluesky',
    content: text,
    tags: tags ?? [],
    publishedAt: createdAt,
    isSynthetic: false,
    url: toPublicUrl(post.uri, post.author.handle),
  };
}

export function createBlueskyProvider(
  credentials: { identifier: string; appPassword: string },
  fetchFn: typeof fetch = fetch,
): LiveSearch {
  let accessToken: string | null = null;

  async function login(): Promise<string> {
    const res = await fetchFn(`${BASE_URL}/com.atproto.server.createSession`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: credentials.identifier,
        password: credentials.appPassword,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Bluesky login failed (HTTP ${res.status})`);
    const body = (await res.json()) as { accessJwt: string };
    return body.accessJwt;
  }

  async function searchOnce(query: string, token: string): Promise<Response> {
    const params = new URLSearchParams({
      q: query,
      limit: String(RESULT_LIMIT),
      sort: 'latest',
    });
    return fetchFn(`${BASE_URL}/app.bsky.feed.searchPosts?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }

  return {
    async search(query) {
      try {
        accessToken ??= await login();
        let res = await searchOnce(query, accessToken);
        // Access tokens last about two hours: log in again once, then retry.
        if (res.status === 400 || res.status === 401) {
          accessToken = await login();
          res = await searchOnce(query, accessToken);
        }
        if (!res.ok) throw new Error(`Bluesky search failed (HTTP ${res.status})`);

        const body = (await res.json()) as { posts?: BlueskyPost[] };
        return (body.posts ?? []).flatMap((post) => toDiscussion(post) ?? []);
      } catch (err) {
        // Message only, never the query, the credentials or the posts.
        console.error('Bluesky search failed:', err instanceof Error ? err.message : 'unknown');
        throw new HttpError(502, 'Bluesky search failed. Try again later or use demo data.');
      }
    },
  };
}
