import { Router } from 'express';
import { HttpError } from '../middleware/errors.js';
import type { LiveSearch } from '../providers/bluesky/bluesky.provider.js';
import type { DiscussionRepository } from '../repositories/discussions.repository.js';
import { searchQuerySchema } from '../schemas/search.schema.js';
import { searchDiscussions } from '../services/search.js';

/** `live` is null when no Bluesky login is configured. */
export function discussionsRouter(repo: DiscussionRepository, live: LiveSearch | null) {
  const router = Router();

  router.get('/', async (req, res) => {
    const { query, source } = searchQuerySchema.parse(req.query);
    if (source === 'bluesky' && !live) {
      throw new HttpError(503, 'Bluesky search is not configured on this server.');
    }

    // Same matching and the same safety labels for both sources; live posts are only held in memory.
    const discussions =
      source === 'bluesky' && live ? await live.search(query) : await repo.listDemo();
    res.json({ data: searchDiscussions(discussions, query), error: null });
  });

  return router;
}
