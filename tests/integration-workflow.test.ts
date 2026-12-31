import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const workflow = read('.github/workflows/integration.yml')
const job = workflow.slice(workflow.indexOf('\n  build-candidate:\n'), workflow.indexOf('\n  integration-gate:\n'))
const steps = job.split(/\n      - /u).slice(1)
const when = (condition: string) => steps.filter(step => step.includes(`if: steps.tested.outputs.reused ${condition}`))
const command = (step: string) => /run: (?:>-\n\s+)?(.+)/u.exec(step)?.[1]

test('main skips only tests that its merged pull request already passed on the same content', () => {
  assert.deepEqual(when("!= 'true'").map(command), ['npx playwright install --with-deps chromium webkit',
    'npm run test:webkit', 'npm run test:drone-browser', 'npm run test:diagnostics-browser',
    `npm run --silent check:plan | grep -q '"id": "spatial"' || npm run test:spatial`, 'npm run check'])
  const lookup = steps.find(step => step.includes('id: tested')) ?? ''
  assert.match(lookup, /if: github\.event_name == 'push'/u)
  assert.equal(/--job=([^"]+)"/u.exec(lookup)?.[1], /\n    name: (.+)/u.exec(job)?.[1])
  assert.equal(/--step=([^"]+)"/u.exec(lookup)?.[1], /^name: (.+)/u.exec(when("!= 'true'").at(-1) ?? '')?.[1])
  assert.ok(steps.findIndex(step => step.includes('npm ci')) < steps.indexOf(lookup))
  assert.doesNotMatch(job, /: write|continue-on-error/u)
})

test('the spatial browser tests run exactly once: in the full check when it selects them, otherwise in their own step', async () => {
  const policy = JSON.parse(read('.agentic-os-validation.json'))
  const spatial = policy.checks.find((check: { id: string }) => check.id === 'spatial')
  assert.ok(spatial.command.at(-1).includes("['run', 'test:spatial']"), 'the selected check runs the same command')
  assert.equal(JSON.parse(read('package.json')).scripts['check:plan'], 'node node_modules/agentic-os/bin/agentic-os-validation.mjs plan')
  const owner = pathToFileURL('node_modules/agentic-os/bin/agentic-os-validation-policy.mjs').href
  const { selectValidationChecks } = await import(owner)
  const selected = (changed: string, included: boolean) => {
    const plan = selectValidationChecks(policy, [changed], {})
    assert.equal(JSON.stringify({ checks: plan.checks }, null, 2).includes('"id": "spatial"'), included, changed)
  }
  selected('src/runtime/SpatialReview.ts', true); selected('.github/workflows/integration.yml', true); selected('src/app.ts', false)
})

test('main always builds and uploads its own release candidate', () => {
  assert.deepEqual(when("== 'true'").map(command), ['npm run check:candidate'])
  const policy = JSON.parse(read('.agentic-os-validation.json'))
  assert.ok(policy.always.includes('candidate'), 'the full check builds the same candidate')
  assert.deepEqual(policy.checks.find((check: { id: string }) => check.id === 'candidate').command, ['npm', 'run', 'check:candidate'])
  for (const name of ['Verify drone plan provenance', 'Verify Apex contract', 'Upload immutable candidate'])
    assert.doesNotMatch(steps.find(step => step.startsWith(`name: ${name}`)) ?? 'if:', /\n        if:/u, name)
})
