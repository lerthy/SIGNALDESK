async function drawArchitecture() {
  setup(1900, 1280);
  // ---- key
  text('Key for shapes:', 24, 56, { size: 34, color: C.red, align: 'left' });
  rc.ellipse(95, 175, 124, 124, O({ stroke: C.red }));
  text('Front\nEnd', 95, 175, { size: 30, color: C.red });
  rc.path(roundedPath(170, 92, 160, 58, 14), O({ stroke: C.red }));
  text('Service', 250, 121, { size: 30, color: C.red });
  rc.polygon(
    [
      [225, 186],
      [290, 226],
      [225, 266],
      [160, 226],
    ],
    O({ stroke: C.red }),
  );
  text('API', 225, 226, { size: 30, color: C.red });
  rc.path(roundedPath(370, 86, 560, 170, 22), O({ stroke: C.ink }));
  text('Solid arrow: data / request flow', 650, 130, { size: 30 });
  text('Dashed arrow: dependency (hosting, fallback, CI)', 650, 176, { size: 30, color: C.orange });
  text('Dotted arrow: people and monitoring', 650, 222, { size: 30, color: C.green });

  // ---- the product
  circle(640, 640, 112, 'Front End', '(React)');
  text('Reviewers', 250, 560, { size: 38, color: C.blue, weight: 700 });
  text('Anyone trying\nthe demo', 250, 690, { size: 38, color: C.blue, weight: 700 });
  arrow(
    [
      [360, 575],
      [525, 612],
    ],
    { style: 'dotted' },
  );
  arrow(
    [
      [380, 688],
      [528, 668],
    ],
    { style: 'dotted' },
  );
  note(
    1,
    'React 19 + TypeScript + Vite + Tailwind CSS v4, running in the browser. It only talks to the API: it holds no secrets and never calls Supabase, Groq or Bluesky.',
    40,
    810,
    400,
  );

  service(
    1060,
    560,
    440,
    190,
    'Express API',
    'Express 5 on Node.js (REST)\nZod checks every request\nroutes → services → repositories',
  );
  arrow([
    [760, 610],
    [1055, 610],
  ]);
  label('GET · POST · PATCH · DELETE\n/api/…', 905, 566, { size: 24 });
  arrow([
    [1055, 684],
    [760, 684],
  ]);
  label('JSON  { data, error }', 905, 722, { size: 24 });
  note(
    2,
    'Helmet, CORS limited to the site, a 50 kb body limit and three rate limits. Errors always use the same envelope and never leak internals.',
    1085,
    805,
    330,
    { size: 23 },
  );

  service(1060, 960, 440, 130, 'Supabase', 'PostgreSQL · Row Level Security on');
  arrow(
    [
      [1450, 750],
      [1450, 955],
    ],
    { both: true },
  );
  label('reads\nwrites', 1408, 905, { size: 24, align: 'right' });
  note(
    3,
    'Stores the synthetic discussions and the saved drafts. Only the API holds the secret key: the browser can never reach the database.',
    1060,
    1130,
    440,
  );

  diamond(1700, 330, 320, 180, 'Groq API', 'AI replies');
  arrow([
    [1480, 560],
    [1590, 400],
  ]);
  arrow([
    [1640, 420],
    [1530, 578],
  ]);
  note(
    4,
    'Strict JSON schema, 15 s timeout, discussion text fenced against prompt injection. Output is validated before use.',
    1560,
    90,
    330,
    { size: 23 },
  );

  service(1060, 220, 440, 100, 'Template reply', 'labelled fallback, never pretends to be AI');
  arrow(
    [
      [1280, 560],
      [1280, 325],
    ],
    { style: 'dashed' },
  );
  label('if Groq fails or times out', 1390, 440, { size: 24, color: C.orange });

  diamond(1700, 640, 320, 150, 'Bluesky API', '(optional, live)');
  arrow([
    [1500, 650],
    [1544, 646],
  ]);
  note(
    5,
    'Live search needs an app password kept on the server. Live posts live in memory for one request and are never stored.',
    1600,
    760,
    290,
  );

  service(1580, 920, 300, 130, 'Safety gate', '5 sensitive topics blocked');
  arrow([
    [1500, 740],
    [1660, 925],
  ]);
  note(
    6,
    'Runs on the server before generating and again before saving, so the API cannot be used to skip it.',
    1560,
    1090,
    330,
  );

  // ---- hosting, CI and monitoring
  service(300, 960, 330, 100, 'Netlify', 'hosts the React app');
  arrow(
    [
      [560, 955],
      [600, 755],
    ],
    { style: 'dashed' },
  );
  service(720, 960, 280, 100, 'Render', 'hosts the API');
  arrow(
    [
      [880, 955],
      [1062, 735],
    ],
    { style: 'dashed' },
  );
  service(420, 1140, 440, 110, 'GitHub Actions CI', 'lint · format · tests · build · audit');
  arrow(
    [
      [520, 1135],
      [470, 1066],
    ],
    { style: 'dashed' },
  );
  arrow(
    [
      [780, 1135],
      [830, 1066],
    ],
    { style: 'dashed' },
  );
  note(
    7,
    'Every pull request must pass CI. Netlify and Render then deploy from the main branch.',
    30,
    1210,
    380,
  );

  diamond(830, 350, 330, 150, 'UptimeRobot', '(keeps Render awake)');
  arrow(
    [
      [930, 395],
      [1070, 565],
    ],
    { style: 'dotted' },
  );
  label('GET /api/health\nevery 5 min', 880, 500, { size: 22, color: C.green });
  note(
    8,
    'The free Render plan sleeps when idle. The pings keep it warm; /api/health touches no database or AI.',
    380,
    318,
    260,
    { size: 22 },
  );

  note(
    9,
    'There is no send endpoint anywhere: SignalDesk never posts to any network. A person copies a reviewed draft and uses it elsewhere.',
    940,
    1230,
    700,
    { size: 24 },
  );
}
