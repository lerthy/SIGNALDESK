import { Router } from 'express';
import { HttpError } from '../middleware/errors.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import type { DiscussionRepository } from '../repositories/discussions.repository.js';
import type { DraftRepository } from '../repositories/drafts.repository.js';
import {
  createDraftSchema,
  type DraftChanges,
  generateRequestSchema,
  idParamSchema,
  updateDraftSchema,
} from '../schemas/draft.schema.js';
import { assertDraftEligible, generateDraft, type DraftSource } from '../services/draft.service.js';
import type { AiProvider } from '../types/draft.js';

// The demo has no login, so drafts get a tighter limit than the rest of the API to slow down abuse.
const DRAFTS_LIMIT_PER_MINUTE = 30;
// Stricter again: each generate call can cost an AI request.
const GENERATE_LIMIT_PER_MINUTE = 10;

interface DraftsRouterDeps {
  discussions: DiscussionRepository;
  drafts: DraftRepository;
  ai: AiProvider | null;
}

// Nothing here sends anything anywhere: drafts are only stored for a person to review.
export function draftsRouter({ discussions, drafts, ai }: DraftsRouterDeps) {
  const router = Router();

  async function loadSource(
    body: { discussionId: string } | { content: string },
  ): Promise<DraftSource> {
    if ('content' in body) return { content: body.content, tags: [] };
    const discussion = await discussions.findDemoById(body.discussionId);
    if (!discussion) throw new HttpError(404, 'Discussion not found');
    return discussion;
  }

  router.use(createRateLimiter(DRAFTS_LIMIT_PER_MINUTE));

  router.post('/generate', createRateLimiter(GENERATE_LIMIT_PER_MINUTE), async (req, res) => {
    const body = generateRequestSchema.parse(req.body);

    res.json({ data: await generateDraft(ai, await loadSource(body), body.tone), error: null });
  });

  router.get('/', async (_req, res) => {
    res.json({ data: await drafts.list(), error: null });
  });

  router.post('/', async (req, res) => {
    const body = createDraftSchema.parse(req.body);
    assertDraftEligible(await loadSource(body));

    const { draftText, tone, aiProvider } = body;
    const discussionId = 'discussionId' in body ? body.discussionId : null;
    res.status(201).json({
      data: await drafts.create({ discussionId, draftText, tone, aiProvider }),
      error: null,
    });
  });

  router.patch('/:id', async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const parsed = updateDraftSchema.parse(req.body);
    // New wording has not been reviewed by anyone yet, unless the caller sets a status explicitly.
    const changes: DraftChanges =
      parsed.draftText !== undefined && parsed.status === undefined
        ? { ...parsed, status: 'draft' }
        : parsed;

    const draft = await drafts.update(id, changes);
    if (!draft) throw new HttpError(404, 'Draft not found');
    res.json({ data: draft, error: null });
  });

  router.delete('/:id', async (req, res) => {
    const { id } = idParamSchema.parse(req.params);

    if (!(await drafts.remove(id))) throw new HttpError(404, 'Draft not found');
    res.json({ data: { id }, error: null });
  });

  return router;
}
