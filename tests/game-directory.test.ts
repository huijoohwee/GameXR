import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import registry from '../shared/games/registry.json' with { type: 'json' }

const directory = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const flight = readFileSync(new URL('../games/spatial-flight-lab/index.html', import.meta.url), 'utf8')

test('GameXR directory lists Spatial Flight Lab before Huhou', () => {
  assert.equal(registry.schema, 'gamexr-games-registry/v1')
  assert.equal(registry.basePath, '/gamexr/games/')
  assert.deepEqual(registry.entries.map((entry) => entry.slug), ['spatial-flight-lab', 'huhou'])
  assert.equal(registry.entries[0]?.kind, 'runtime')
  assert.equal(registry.entries[0]?.canonicalRoute, '/gamexr/games/spatial-flight-lab/')
  assert.deepEqual(registry.entries[0]?.aliases, ['/gamexr/flight/'])
  assert.equal(registry.entries[0]?.sourceRoot, 'games/spatial-flight-lab')
  assert.equal(registry.entries[1]?.kind, 'static')
  assert.equal(registry.entries[1]?.canonicalRoute, '/gamexr/games/huhou/')
})

test('directory and Spatial Flight Lab keep separate entry documents', () => {
  assert.match(directory, /src="\/src\/directory\/main\.ts"/)
  assert.doesNotMatch(directory, /src="\/src\/main\.ts"/)
  assert.match(flight, /src="\/src\/main\.ts"/)
  assert.match(flight, /<title>Spatial Flight Lab<\/title>/)
  assert.match(directory, /<title>GameXR<\/title>/)
})
