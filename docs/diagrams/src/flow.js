async function drawFlow() {
  setup(1500, 2700);
  const X = 750;
  const oval = (cx, cy, w, h, str, color = C.red) => {
    rc.ellipse(cx, cy, w, h, O({ stroke: color }));
    text(str, cx, cy, { size: 30, color, weight: 700 });
  };
  const step = (cx, cy, w, h, title, sub) =>
    service(cx - w / 2, cy - h / 2, w, h, title, sub, { tsize: 32, ssize: 25 });
  const decide = (cx, cy, w, h, str) => {
    rc.polygon(
      [
        [cx, cy - h / 2],
        [cx + w / 2, cy],
        [cx, cy + h / 2],
        [cx - w / 2, cy],
      ],
      O(),
    );
    text(str, cx, cy, { size: 29, weight: 700 });
  };
  text('Key:', 30, 50, { size: 34, color: C.red, align: 'left' });
  rc.ellipse(120, 120, 130, 60, O({ stroke: C.red }));
  text('start / end', 120, 120, { size: 24, color: C.red });
  rc.path(roundedPath(210, 92, 130, 56, 14), O({ stroke: C.red }));
  text('step', 275, 120, { size: 26, color: C.red });
  rc.polygon(
    [
      [420, 88],
      [490, 120],
      [420, 152],
      [350, 120],
    ],
    O({ stroke: C.red }),
  );
  text('decision', 420, 120, { size: 24, color: C.red });

  oval(X, 70, 400, 70, 'A reviewer opens SignalDesk');
  arrow([
    [X, 106],
    [X, 142],
  ]);
  step(X, 190, 520, 96, 'Search', 'keywords or #hashtags · Demo data or Bluesky');
  arrow([
    [X, 240],
    [X, 280],
  ]);
  decide(X, 360, 360, 150, 'Input valid?');
  label('Zod: 2 to 100 characters', 505, 360, { size: 24, align: 'right' });
  arrow([
    [X + 180, 360],
    [1010, 360],
  ]);
  label('no', 968, 335, { size: 28, color: C.red });
  step(1210, 360, 320, 96, 'Clear 400 message', 'tell the reviewer what to fix');
  arrow(
    [
      [1210, 310],
      [1210, 190],
      [1015, 190],
    ],
    { curve: true },
  );
  arrow([
    [X, 435],
    [X, 480],
  ]);
  label('yes', X + 28, 458, { size: 28, color: C.red });
  decide(X, 570, 340, 140, 'Which source?');
  arrow([
    [X - 170, 570],
    [330, 570],
    [330, 665],
  ]);
  label('Demo data', 470, 545, { size: 26 });
  arrow([
    [X + 170, 570],
    [1170, 570],
    [1170, 665],
  ]);
  label('Bluesky (optional)', 1000, 545, { size: 26 });
  step(330, 720, 440, 110, 'Read synthetic discussions', 'from Supabase (18 examples)');
  step(1170, 720, 440, 110, 'Search live public posts', 'held in memory, never stored');
  arrow(
    [
      [330, 775],
      [330, 860],
      [X - 150, 880],
    ],
    { curve: true },
  );
  arrow(
    [
      [1170, 775],
      [1170, 860],
      [X + 150, 880],
    ],
    { curve: true },
  );
  step(
    X,
    930,
    560,
    150,
    'Match and label',
    'every keyword must appear in the text or tags\nexplain why it matched\nmark each result: Draft allowed or blocked',
  );
  arrow([
    [X, 1005],
    [X, 1060],
  ]);
  step(X, 1110, 480, 96, 'The reviewer opens a discussion', 'full text, source, date, tags');
  arrow([
    [X, 1160],
    [X, 1215],
  ]);
  decide(X, 1300, 400, 150, 'Draft allowed?');
  label('safety gate (5 topics)', X - 230, 1300, { size: 24, align: 'right', color: C.red });
  arrow([
    [X + 200, 1300],
    [1000, 1300],
  ]);
  label('no', 968, 1275, { size: 28, color: C.red });
  step(1210, 1300, 360, 130, 'Blocked', 'the reason is shown\nno draft can be created');
  arrow([
    [1210, 1365],
    [1210, 1470],
  ]);
  oval(1210, 1510, 200, 64, 'stop');
  arrow([
    [X, 1375],
    [X, 1430],
  ]);
  label('yes', X + 28, 1402, { size: 28, color: C.red });
  step(X, 1480, 520, 96, 'Choose a tone, Generate', 'Friendly · Professional · Empathetic');
  arrow([
    [X, 1530],
    [X, 1575],
  ]);
  decide(X, 1665, 440, 160, 'Groq answered\nvalid and in time?');
  arrow([
    [X + 220, 1665],
    [1000, 1665],
  ]);
  label('no', 978, 1640, { size: 28, color: C.red });
  step(1210, 1665, 360, 110, 'Template reply', 'labelled "not AI-generated"');
  arrow([
    [X, 1745],
    [X, 1800],
  ]);
  label('yes', X + 28, 1772, { size: 28, color: C.red });
  step(X, 1850, 520, 96, 'Reply shown, labelled', '"AI-generated with Groq"');
  arrow(
    [
      [1210, 1720],
      [1210, 1950],
      [X + 270, 1990],
    ],
    { curve: true },
  );
  arrow([
    [X, 1900],
    [X, 1945],
  ]);
  step(X, 1995, 520, 96, 'The reviewer edits the reply', 'nothing has been saved yet');
  arrow([
    [X, 2045],
    [X, 2090],
  ]);
  step(X, 2140, 560, 100, 'Save draft', 'the server checks the safety gate again');
  arrow([
    [X, 2192],
    [X, 2240],
  ]);
  decide(X, 2330, 440, 160, 'What does the\nreviewer decide?');
  const outs = [
    [220, 'Mark reviewed', 'status: Reviewed'],
    [560, 'Dismiss', 'status: Dismissed'],
    [940, 'Edit the text', 'back to Draft'],
    [1280, 'Delete', 'removed'],
  ];
  outs.forEach(([x, t, sub]) => {
    arrow(
      [
        [x < X ? X - 220 : X + 220, 2330],
        [x, 2330],
        [x, 2425],
      ].filter((p, i, a) => !(i === 0 && Math.abs(p[0] - x) < 1)),
      {},
    );
    step(x, 2480, 290, 100, t, sub);
  });
  arrow(
    [
      [560, 2535],
      [560, 2590],
      [X - 90, 2610],
    ],
    { curve: true },
  );
  arrow(
    [
      [220, 2535],
      [220, 2610],
      [X - 250, 2630],
    ],
    { curve: true },
  );
  arrow(
    [
      [940, 2535],
      [940, 2590],
      [X + 90, 2610],
    ],
    { curve: true },
  );
  oval(X, 2640, 640, 80, 'Copy it and use it yourself: nothing is ever sent');
  // notes
  note(
    1,
    'Matching is plain keyword overlap. It says the topic is relevant, never anything about the person.',
    40,
    300,
    330,
  );
  note(
    2,
    'Bluesky needs a server-side app password. Without it only demo data is searched.',
    1020,
    450,
    440,
  );
  note(
    3,
    'Blocked topics: bereavement, pregnancy, health, financial distress, family circumstances.',
    40,
    1240,
    340,
  );
  note(
    4,
    'The same template is used when no Groq key is set, so the app always works.',
    40,
    1660,
    340,
  );
  note(
    5,
    'Editing a reviewed draft sends it back to Draft, because new wording has not been reviewed.',
    1100,
    2575,
    380,
  );
}
