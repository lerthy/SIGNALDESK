import { describe, expect, it, vi } from 'vitest';
import { createBlueskyProvider } from './bluesky.provider.js';

const credentials = { identifier: 'me.bsky.social', appPassword: 'xxxx-xxxx-xxxx-xxxx' };

const post = {
  uri: 'at://did:plc:abc/app.bsky.feed.post/3kxyz',
  author: { handle: 'someone.bsky.social', displayName: 'Some One', avatar: 'https://x/a.jpg' },
  record: { text: 'What is a deductible?', createdAt: '2026-11-01T10:00:00Z', tags: ['insurance'] },
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('createBlueskyProvider', () => {
  it('logs in, searches, and keeps only text, date, tags and a public link', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ accessJwt: 'jwt-1' }))
      .mockResolvedValueOnce(json({ posts: [post, { ...post, record: {} }] }));

    const results = await createBlueskyProvider(credentials, fetchFn).search('deductible');

    expect(results).toEqual([
      {
        id: post.uri,
        source: 'Bluesky',
        content: 'What is a deductible?',
        tags: ['insurance'],
        publishedAt: '2026-11-01T10:00:00Z',
        isSynthetic: false,
        url: 'https://bsky.app/profile/someone.bsky.social/post/3kxyz',
      },
    ]);
    // No author name or avatar leaks into the result.
    expect(JSON.stringify(results)).not.toContain('Some One');
    expect(String(fetchFn.mock.calls[1]?.[0])).toContain('q=deductible');
  });

  it('reuses the session, and logs in again once when the token has expired', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ accessJwt: 'old' }))
      .mockResolvedValueOnce(json({ error: 'ExpiredToken' }, 400))
      .mockResolvedValueOnce(json({ accessJwt: 'new' }))
      .mockResolvedValueOnce(json({ posts: [post] }));

    const results = await createBlueskyProvider(credentials, fetchFn).search('deductible');
    expect(results).toHaveLength(1);
    expect(fetchFn).toHaveBeenCalledTimes(4);
  });

  it('fails with a generic 502 that never contains the credentials', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(json({}, 401));

    const error = await createBlueskyProvider(credentials, fetchFn)
      .search('deductible')
      .catch((e: unknown) => e);

    expect(error).toMatchObject({ status: 502 });
    expect(JSON.stringify(error)).not.toContain(credentials.appPassword);
  });
});
