import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const workflow = read('.github/workflows/integration.yml')
const job = workflow.slice(workflow.indexOf('\n  build-candidate:\n'), workflow.indexOf('\n  integration-gate:\n'))
const steps = job.split(/\n      - /u).slice(1)
const when = (condition: string) => steps.filter(step => step.includes(`if: steps.tested.outputs.reused ${condition}`))
const command = (step: string) => /run: (.+)/u.exec(step)?.[1]

test('main skips only tests that its merged pull request already passed on the same content', () => {
  assert.deepEqual(when("!= 'true'").map(command), ['npx playwright install --with-deps chromium webkit',
    'npm run test:webkit', 'npm run test:drone-browser', 'npm run test:diagnostics-browser', 'npm run test:spatial', 'npm run check'])
  const lookup = steps.find(step => step.includes('id: tested')) ?? ''
  assert.match(lookup, /if: github\.event_name == 'push'/u)
  assert.equal(/--job=([^"]+)"/u.exec(lookup)?.[1], /\n    name: (.+)/u.exec(job)?.[1])
  assert.equal(/--step=([^"]+)"/u.exec(lookup)?.[1], /^name: (.+)/u.exec(when("!= 'true'").at(-1) ?? '')?.[1])
  assert.ok(steps.findIndex(step => step.includes('npm ci')) < steps.indexOf(lookup))
  assert.doesNotMatch(job, /: write|continue-on-error/u)
})

test('main always builds and uploads its own release candidate', () => {
  assert.deepEqual(when("== 'true'").map(command), ['npm run check:candidate'])
  const policy = JSON.parse(read('.agentic-os-validation.json'))
  assert.ok(policy.always.includes('candidate'), 'the full check builds the same candidate')
  assert.deepEqual(policy.checks.find((check: { id: string }) => check.id === 'candidate').command, ['npm', 'run', 'check:candidate'])
  for (const name of ['Verify drone plan provenance', 'Verify Apex contract', 'Upload immutable candidate'])
    assert.doesNotMatch(steps.find(step => step.startsWith(`name: ${name}`)) ?? 'if:', /\n        if:/u, name)
})
