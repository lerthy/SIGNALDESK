async function drawSequence() {
  setup(1900, 2260);
  const P = { user: 190, web: 530, api: 900, db: 1290, ai: 1680 };
  const names = [
    ['user', 'Reviewer', 'in the browser'],
    ['web', 'React app', 'Netlify'],
    ['api', 'Express API', 'Render'],
    ['db', 'Supabase', 'PostgreSQL'],
    ['ai', 'Groq', 'AI model'],
  ];
  const top = 70,
    bottom = 2170;
  names.forEach(([k, t, sub]) => {
    service(P[k] - 150, top - 50, 300, 100, t, sub, { tsize: 36, ssize: 25 });
    rc.line(
      P[k],
      top + 56,
      P[k],
      bottom,
      O({ stroke: C.grey, strokeLineDash: [10, 12], strokeWidth: 1.8 }),
    );
  });
  const msg = (a, b, y, str, { ret = false, w = 0 } = {}) => {
    const x1 = P[a] + (P[a] < P[b] ? 8 : -8),
      x2 = P[b] + (P[a] < P[b] ? -8 : 8);
    arrow(
      [
        [x1, y],
        [x2, y],
      ],
      { style: ret ? 'ret' : 'solid' },
    );
    label(str, (x1 + x2) / 2, y - 26, { size: 25 });
  };
  const self = (a, y, str, color = C.ink) => {
    const x = P[a] + 8;
    arrow([
      [x, y],
      [x + 80, y],
      [x + 80, y + 40],
      [x + 6, y + 40],
    ]);
    text(str, x + 96, y + 20, { size: 25, color, align: 'left' });
  };
  const phase = (y, t) => {
    rc.line(30, y, 1870, y, O({ stroke: C.red, strokeLineDash: [4, 12], strokeWidth: 1.6 }));
    text(t, 40, y + 28, { size: 32, color: C.red, weight: 700, align: 'left' });
  };

  phase(150, 'A  Search');
  msg('user', 'web', 240, 'types keywords, Search');
  msg('web', 'api', 310, 'GET /api/discussions?query=…');
  self('api', 340, 'rate limit, Zod checks the query');
  msg('api', 'db', 440, 'list the synthetic discussions');
  msg('db', 'api', 500, 'rows', { ret: true });
  self('api', 520, 'keyword match + safety label per result');
  msg('api', 'web', 640, '{ data: results, error: null }', { ret: true });
  msg('web', 'user', 700, 'results, each with "why it matched"', { ret: true });

  phase(770, 'B  Generate');
  msg('user', 'web', 860, 'picks a tone, Generate');
  msg('web', 'api', 930, 'POST /api/drafts/generate');
  msg('api', 'db', 1000, 'find the discussion');
  msg('db', 'api', 1050, 'discussion', { ret: true });
  self('api', 1080, 'safety gate: blocked → 422 + reason', C.red);
  msg('api', 'ai', 1190, 'ask for a reply (strict JSON schema)');
  msg('ai', 'api', 1250, 'reply JSON, validated with Zod', { ret: true });
  self('api', 1275, 'if Groq fails: labelled template reply', C.orange);
  msg('api', 'web', 1395, '{ suggestedReply, approach, aiProvider }', { ret: true });
  msg('web', 'user', 1455, 'reply shown, nothing saved yet', { ret: true });

  phase(1520, 'C  Save and review');
  msg('user', 'web', 1610, 'edits the reply, Save draft');
  msg('web', 'api', 1680, 'POST /api/drafts');
  self('api', 1710, 'Zod checks, safety gate runs again');
  msg('api', 'db', 1810, 'insert the draft (status: draft)');
  msg('db', 'api', 1860, 'row', { ret: true });
  msg('api', 'web', 1910, '201 { data: draft }', { ret: true });
  msg('user', 'web', 1990, 'Reviewed / Dismiss / Edit');
  msg('web', 'api', 2050, 'PATCH /api/drafts/:id');
  msg('api', 'db', 2110, 'update (new text → Draft)');
  msg('db', 'web', 2150, 'updated draft', { ret: true });
  // notes
  note(
    1,
    'Nothing here sends anything anywhere. The React app only ever talks to the API.',
    1330,
    190,
    520,
  );
  note(
    2,
    'The discussion text is fenced with markers so it cannot give the model instructions.',
    215,
    1000,
    290,
  );
  note(
    3,
    'Live Bluesky posts (optional) follow the same path, but the browser sends the post text instead of an id, and it is never stored.',
    1330,
    1560,
    520,
  );
}
