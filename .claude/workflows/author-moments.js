export const meta = {
  name: 'author-moments',
  description: 'Plan, author, review and index new kit moments (mountable page effects) in batches',
  whenToUse: 'Grow kit/moments with tested effects. args: { count, perBatch, brief, model }',
  phases: [
    { title: 'Plan', detail: 'one planner proposes the moments to add' },
    { title: 'Author', detail: 'one agent per batch writes and tests its moments' },
    { title: 'Review', detail: 'a fresh agent tries to break each batch' },
    { title: 'Fix', detail: 'repairs what review found, once' },
    { title: 'Index', detail: 'merges the catalog and runs the whole kit suite' },
  ],
}

// args: { count: how many moments (default 6, max 60), perBatch: moments per author (default 3,
// max 5; one agent per batch keeps the cost of each agent's start-up shared), brief: extra
// direction for the planner, model: a model for every agent (default: the session's model) }
const cfg = Object.assign({ count: 6, perBatch: 3, brief: '' }, args || {})
const count = Math.max(1, Math.min(60, Number(cfg.count) || 6))
const perBatch = Math.max(1, Math.min(5, Number(cfg.perBatch) || 3))
const withModel = (opts) => (cfg.model ? Object.assign({ model: cfg.model }, opts) : opts)
const names = (batch) => batch.map((m) => m.name).join(', ')

const ENTRY = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    kind: { type: 'string', enum: ['type', 'scroll', 'image', 'canvas', 'webgl', 'cursor', 'transition', 'data', 'control'] },
    needs: { type: 'array', items: { type: 'string', enum: ['none', 'photos', 'sequence'] } },
    fits: { type: 'array', items: { type: 'string', enum: ['product', 'studio', 'shop', 'editorial', 'place', 'launch'] } },
    intensity: { type: 'integer', enum: [1, 2, 3] },
    summary: { type: 'string' },
    packs: { type: 'array', items: { type: 'string' } },
  },
  required: ['name', 'kind', 'needs', 'fits', 'intensity', 'summary', 'packs'],
}
const PLAN_SCHEMA = {
  type: 'object',
  properties: {
    moments: {
      type: 'array',
      items: {
        type: 'object',
        properties: Object.assign({}, ENTRY.properties, {
          idea: { type: 'string' },
          why: { type: 'string' },
        }),
        required: ENTRY.required.concat(['idea', 'why']),
      },
    },
  },
  required: ['moments'],
}
const AUTHOR_SCHEMA = {
  type: 'object',
  properties: {
    done: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, entry: ENTRY, notes: { type: 'string' } }, required: ['name', 'entry'] } },
    failed: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, reason: { type: 'string' } }, required: ['name', 'reason'] } },
  },
  required: ['done', 'failed'],
}
const REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    verdicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          verdict: { type: 'string', enum: ['keep', 'fix', 'drop'] },
          issues: { type: 'array', items: { type: 'string' } },
          reason: { type: 'string' },
        },
        required: ['name', 'verdict', 'issues', 'reason'],
      },
    },
  },
  required: ['verdicts'],
}
const FIX_SCHEMA = {
  type: 'object',
  properties: {
    fixed: { type: 'array', items: { type: 'string' } },
    stillFailing: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, reason: { type: 'string' } }, required: ['name', 'reason'] } },
  },
  required: ['fixed', 'stillFailing'],
}
const INDEX_SCHEMA = {
  type: 'object',
  properties: {
    indexed: { type: 'array', items: { type: 'string' } },
    removed: { type: 'array', items: { type: 'string' } },
    testsPass: { type: 'boolean' },
    notes: { type: 'string' },
  },
  required: ['indexed', 'removed', 'testsPass', 'notes'],
}

const HOUSE = `You are working in the ultraweb plugin repository (the current directory). Read kit/README.md and kit/AUTHORING.md before anything else; AUTHORING.md is the contract. Do not commit, push or open a pull request. Do not launch other agents.`

phase('Plan')
const plan = await agent(
  `${HOUSE}

Plan exactly ${count} new kit moments. Also read kit/moments/index.json (what exists, so nothing is duplicated) and every packs/*/pack.json (the design packs a moment may be mounted in, and their characters).

Each moment must be worth mounting by the test in AUTHORING.md under "What is worth adding". Spread them: across kinds, across the six site kinds, and so that every design pack gains at least one moment that suits its character. Prefer effects that carry the client's own content (words, figures, a table, pictures) over ornament. Keep each one buildable in one vanilla ES module of 14 KB with no libraries.

For each moment give its catalog fields, plus "idea" (four or five sentences: what a visitor sees and does, what content the builder supplies, the two or three options, and what reduced motion, no JavaScript and a phone each get) and "why" (what it adds that no existing moment does).${cfg.brief ? `\n\nExtra direction from the maintainer: ${cfg.brief}` : ''}`,
  withModel({ label: 'plan', schema: PLAN_SCHEMA })
)
if (!plan || !Array.isArray(plan.moments) || !plan.moments.length) return { error: 'the planner returned no moments' }
const planned = plan.moments.slice(0, count)
if (plan.moments.length > count) log(`the planner proposed ${plan.moments.length}; keeping the first ${count}`)
const batches = []
for (let i = 0; i < planned.length; i += perBatch) batches.push(planned.slice(i, i + perBatch))
log(`${planned.length} moment(s) in ${batches.length} batch(es): ${planned.map((m) => m.name).join(', ')}`)

const authorPrompt = (batch) => `${HOUSE}

Author these kit moments, each in its own folder kit/moments/<name>/ (moment.js, moment.css, README.md, demo.html):

${batch.map((m) => `- ${m.name} (${m.kind}, intensity ${m.intensity}, needs ${m.needs.join('+')}): ${m.summary}\n  Idea: ${m.idea}\n  Suits packs: ${m.packs.join(', ') || 'none named'}`).join('\n')}

Rules:
- Write only inside those folders. Do not edit kit/moments/index.json, any other moment, the tests or the scripts. Other agents are writing other folders at the same time.
- For each moment run KIT_ONLY=<name> node --test tests/kit.test.mjs until it passes, then look at its demo as AUTHORING.md says, at 1440 and 375 wide and with reduced motion, and fix what you see.
- Then check it inside one design pack it suits: make a scratch page outside the repository that links that pack's pack.css and fonts, mount the moment with the markup from your README, and confirm it takes the pack's colours and type and logs no error.
- If a moment cannot be made to satisfy the contract, delete its folder and report it under "failed" with the reason. A missing moment is better than a broken one.

Return, for each finished moment, its catalog entry (bytes are worked out later) and one line of notes.`

const reviewPrompt = (batch, authored) => `${HOUSE}

Review these newly authored kit moments as someone who expects them to be broken: ${authored.done.map((d) => d.name).join(', ')}. You did not write them. Do not edit their files; report.

For each one:
1. Run KIT_ONLY=<name> node --test tests/kit.test.mjs.
2. Read moment.js and moment.css against every numbered point of the contract in kit/AUTHORING.md, the reviewer's points 5 to 10 especially: work only near the screen and in a visible tab, a pause control on anything that loops, keyboard and focus, split text still readable to assistive technology, only the allowed tokens, no network, WebGL fallback.
3. Serve the kit and drive the demo with Playwright at 1440 and at 375 wide: scroll through it, tab through it, take screenshots and look at them. Repeat with reduced motion emulated and with JavaScript disabled.
4. Check the README is true: the markup it gives mounts the moment, every option exists and does what the table says, the stated weight is close.
5. Judge whether it is worth having: would a visitor notice it and would a builder reach for it, or is it one of the effects AUTHORING.md says every generated page has?

Verdict per moment: "keep" (ready), "fix" (worth having; list each defect precisely enough to act on), or "drop" (not worth having, or beyond repair; say why). When unsure between keep and fix, choose fix.`

const fixPrompt = (toFix) => `${HOUSE}

A reviewer found defects in these kit moments. Fix exactly what is listed, in kit/moments/<name>/ only, then run KIT_ONLY=<name> node --test tests/kit.test.mjs and look at the demo again at 1440 and 375 wide.

${toFix.map((v) => `- ${v.name}:\n${v.issues.map((x) => `    * ${x}`).join('\n')}`).join('\n')}

If a defect cannot be fixed within the contract, delete that moment's folder and report it under "stillFailing".`

const states = await pipeline(
  batches,
  (batch, _item, i) =>
    agent(authorPrompt(batch), withModel({ label: `author ${i + 1}: ${names(batch)}`, phase: 'Author', schema: AUTHOR_SCHEMA })),
  (authored, batch, i) => {
    if (!authored || !authored.done.length) return { authored: authored || { done: [], failed: batch.map((m) => ({ name: m.name, reason: 'the author agent did not finish' })) }, review: null }
    return agent(reviewPrompt(batch, authored), withModel({ label: `review ${i + 1}: ${names(batch)}`, phase: 'Review', schema: REVIEW_SCHEMA })).then((review) => ({ authored, review }))
  },
  (state, batch, i) => {
    const verdicts = (state.review && state.review.verdicts) || []
    const toFix = verdicts.filter((v) => v.verdict === 'fix')
    if (!toFix.length) return state
    return agent(fixPrompt(toFix), withModel({ label: `fix ${i + 1}: ${toFix.map((v) => v.name).join(', ')}`, phase: 'Fix', schema: FIX_SCHEMA })).then((fix) => Object.assign({}, state, { fix }))
  }
)

const kept = []
const dropped = []
for (const state of states.filter(Boolean)) {
  const verdicts = (state.review && state.review.verdicts) || []
  const fixed = (state.fix && state.fix.fixed) || []
  for (const f of state.authored.failed) dropped.push({ name: f.name, reason: `not authored: ${f.reason}` })
  for (const d of state.authored.done) {
    const v = verdicts.find((x) => x.name === d.name)
    if (!v) kept.push({ entry: d.entry, note: state.review ? 'the reviewer gave no verdict' : 'not reviewed: the review agent did not finish' })
    else if (v.verdict === 'keep') kept.push({ entry: d.entry, note: 'reviewed: keep' })
    else if (v.verdict === 'fix' && fixed.includes(d.name)) kept.push({ entry: d.entry, note: `fixed after review: ${v.issues.length} issue(s)` })
    else dropped.push({ name: d.name, reason: v.verdict === 'drop' ? `reviewer: ${v.reason}` : 'review defects were not fixed' })
  }
}
if (states.some((s) => !s)) log('a batch was lost before it finished; its moments are in neither list')
log(`kept ${kept.length}, dropped ${dropped.length}`)

phase('Index')
const index = await agent(
  `${HOUSE}

Finish a batch of new kit moments.

1. Add these entries to kit/moments/index.json, after the existing ones, keeping the file's formatting. Set each "bytes" to the size of its moment.js plus its moment.css. Skip an entry whose folder does not exist, and say so.
${JSON.stringify(kept.map((k) => k.entry), null, 2)}
2. Delete these folders under kit/moments/ if they exist: ${dropped.map((d) => d.name).join(', ') || '(none)'}.
3. Remove any "packs" id that is not a folder under packs/.
4. Run node --test tests/kit.test.mjs tests/packs.test.mjs and node scripts/lint-corpus.mjs. If a new moment fails the full suite, remove its entry and its folder and report it; do not weaken a test. Change nothing outside kit/moments/.

Report which moments are indexed, which were removed, whether the tests pass, and anything a maintainer should know.`,
  withModel({ label: 'index', schema: INDEX_SCHEMA })
)

return { planned: planned.map((m) => m.name), kept: kept.map((k) => ({ name: k.entry.name, note: k.note })), dropped, index }
