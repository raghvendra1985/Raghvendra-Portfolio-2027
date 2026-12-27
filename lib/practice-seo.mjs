/** Titles, descriptions and JSON-LD for the practice tools and learning page. */

export const ORIGIN = 'https://www.raghvendrasingh.com';

const provider = {
  '@type': 'Person',
  name: 'Raghvendra Singh',
  url: `${ORIGIN}/`
};

export const tools = [
  {
    slug: 'decision-evaluator',
    name: 'Product Decision Evaluator',
    title: 'Free design decision evaluator tool — Raghvendra Singh',
    description: 'Free design decision evaluator. Score a product flow on choice, recovery, context and state. No signup.'
  },
  {
    slug: 'ai-readiness-scorecard',
    name: 'AI & Product Workflow Readiness Scorecard',
    title: 'Free AI readiness scorecard — Raghvendra Singh',
    description: 'Free AI readiness scorecard for founders and design leads. A 2-minute check of where human judgement sits in an AI workflow. No signup.'
  },
  {
    slug: 'brief-me',
    name: 'Brief Me',
    title: 'Free design brief tool — Raghvendra Singh',
    description: 'Free design brief tool. Turn a vague opportunity into a bounded project brief before you start making. No signup.'
  },
  {
    slug: 'portfolio-roast',
    name: 'Portfolio Roast',
    title: 'Free portfolio case-study audit — Raghvendra Singh',
    description: 'Free portfolio case study checklist for designers. A self-check of 8 evidence criteria, not an AI critique or a quality score. No signup.'
  },
  {
    slug: 'jury-me',
    name: 'Jury Me',
    title: 'Free design jury rehearsal — Raghvendra Singh',
    description: 'Free design jury rehearsal. Practise the decisions behind a project before a critique. No signup.'
  },
  {
    slug: 'design-roulette',
    name: 'Design Roulette',
    title: 'Free design challenge generator — Raghvendra Singh',
    description: 'Free design challenge generator. Draw a focused challenge and start making. No signup.'
  },
  {
    slug: 'design-iq',
    name: 'Design IQ',
    title: 'Free design practice reflection — Raghvendra Singh',
    description: 'Free design practice reflection. See where observation, framing, making and reflection need work. No signup.'
  },
  {
    slug: 'sketch-roulette',
    name: 'Sketch Roulette',
    title: 'Free sketch drill for designers — Raghvendra Singh',
    description: 'Free sketch drill. Combine an object, a user and a constraint into a timed sketch. No signup.'
  },
  {
    slug: 'crit-card',
    name: 'Crit Card',
    title: 'Free design critique question tool — Raghvendra Singh',
    description: 'Free design critique question tool. Draw one question and answer it with evidence. No signup.'
  },
  {
    slug: 'idea-gym',
    name: 'Idea Gym',
    title: 'Free idea gym for designers — Raghvendra Singh',
    description: 'Free idea gym for designers. Three timed rounds to build range, then choose one idea to test. No signup.'
  },
  {
    slug: 'what-should-i-design',
    name: 'What Should I Design?',
    title: 'Free next-project picker for designers — Raghvendra Singh',
    description: 'Free next-project picker for designers. Choose a project that matches your goal, medium and time. No signup.'
  },
  {
    slug: 'design-dare',
    name: 'Design Dare',
    title: 'Free design dare generator — Raghvendra Singh',
    description: 'Free design dare generator. Make and defend a point of view under a constraint. No signup.'
  },
  {
    slug: 'design-detective',
    name: 'Design Detective',
    title: 'Free observation log for designers — Raghvendra Singh',
    description: 'Free observation log for designers. Separate what you saw from what you inferred. No signup.'
  },
  {
    slug: 'design-entrance-simulator',
    name: 'Design Entrance Simulator',
    title: 'Free design entrance practice set — Raghvendra Singh',
    description: 'Free design entrance practice set. A timed original exercise for observation, concept and communication. Not an official paper. No signup.'
  },
  {
    slug: '100-design-prompts',
    name: '100 Design Prompts',
    title: '100 free design prompts — Raghvendra Singh',
    description: '100 free design prompts across ten everyday contexts. Make a small prototype and name one assumption. No signup.'
  }
];

export const toolsIndex = {
  path: '/tools/',
  title: 'Free design practice tools — Raghvendra Singh',
  description: 'Free, no-signup practice tools for designers: a decision evaluator, an AI readiness scorecard, briefs, critique and timed drills.'
};

export const learningCourses = [
  ['Design Thinking Workshop', 'Frame a human-centred problem and test a small response.'],
  ['Design Process Workshop', 'Make the path from question to evidence visible.'],
  ['Concept Design Workshop', 'Develop distinct concepts and choose one using explicit criteria.'],
  ['Design Elective Workshop', 'Plan a focused cross-disciplinary design exploration.'],
  ['Portfolio Development Workshop', 'Turn one project into an evidence-led case study.'],
  ['UX / UI Design Workshop', 'Connect one user task to a clear, testable interface.'],
  ['Game Design Workshop', 'Prototype and playtest one meaningful game loop.'],
  ['Data Visualisation Workshop', 'Choose and test an honest visual explanation of data.']
];

export const learningPage = {
  path: '/learning/',
  title: 'Self-paced design learning — Raghvendra Singh',
  description: 'Self-paced design learning: course outlines and free worksheets, plus workshops in design and applied AI. No signup to start.'
};

export function toolUrl(slug) {
  return `${ORIGIN}/tools/${slug}/`;
}

export function webApplication(tool) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.name,
    description: tool.description,
    url: toolUrl(tool.slug),
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Web',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR'
    },
    provider
  };
}

export function toolsItemList() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Free design practice tools',
    itemListElement: tools.map((tool, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: tool.name,
      url: toolUrl(tool.slug)
    }))
  };
}

export function learningItemList() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Self-paced design learning',
    url: `${ORIGIN}/learning/`,
    itemListElement: learningCourses.map(([name, description], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Course',
        name,
        description,
        provider,
        url: `${ORIGIN}/learning/#course-outlines`
      }
    }))
  };
}

function escapeAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export function jsonLdScript(data) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<script type="application/ld+json" id="practice-jsonld">${json}</script>`;
}

export function metaBlock({title, description, url, image}) {
  const picture = image || `${ORIGIN}/assets/og-home.png`;
  return [
    `<meta name="description" content="${escapeAttr(description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${escapeAttr(title)}">`,
    `<meta property="og:description" content="${escapeAttr(description)}">`,
    `<meta property="og:image" content="${picture}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeAttr(title)}">`,
    `<meta name="twitter:description" content="${escapeAttr(description)}">`,
    `<meta name="twitter:image" content="${picture}">`
  ].join('');
}
