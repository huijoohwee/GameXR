import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'

type LockPackage = { integrity?: string }
type PackageLock = { packages?: Record<string, LockPackage> }
type TarMember = Readonly<{ name: string; payload: Buffer }>

const packageLock = JSON.parse(
  readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'),
) as PackageLock
const forbiddenArchiveTokens = [
  new RegExp(['know', 'grph'].join(''), 'iu'),
  new RegExp(['agnt', 'grph'].join(''), 'iu'),
  new RegExp(
    `\\b(?:${[
      ['KNOW', 'GRPH_'].join(''),
      ['AGNT', 'GRPH_'].join(''),
      ['K', 'G_'].join(''),
    ].join('|')})[A-Z0-9_]*`,
    'u',
  ),
] as const

function readTarText(bytes: Buffer, start: number, length: number): string {
  return bytes.subarray(start, start + length).toString('utf8').replace(/\0.*$/su, '')
}

function readTarSize(bytes: Buffer): number {
  const value = readTarText(bytes, 124, 12).trim()
  const size = value === '' ? 0 : Number.parseInt(value, 8)
  assert.ok(Number.isSafeInteger(size) && size >= 0, `invalid tar member size: ${value}`)
  return size
}

function unpackTar(bytes: Buffer): readonly TarMember[] {
  const members: TarMember[] = []
  let offset = 0

  while (offset + 512 <= bytes.length) {
    const header = bytes.subarray(offset, offset + 512)
    if (header.every(byte => byte === 0)) break

    const name = readTarText(header, 0, 100)
    const prefix = readTarText(header, 345, 155)
    const memberName = prefix ? `${prefix}/${name}` : name
    const size = readTarSize(header)
    const payloadStart = offset + 512
    const payloadEnd = payloadStart + size
    assert.ok(payloadEnd <= bytes.length, `${memberName} exceeds its tar payload`)
    members.push({ name: memberName, payload: bytes.subarray(payloadStart, payloadEnd) })
    offset = payloadStart + Math.ceil(size / 512) * 512
  }

  assert.ok(members.length > 0, 'archive must contain at least one tar member')
  return members
}

function assertCanonicalArchiveText(value: string, label: string): void {
  for (const token of forbiddenArchiveTokens) assert.doesNotMatch(value, token, label)
}

for (const dependency of [
  {
    archive: '../vendor/agentic-graph-apple-spatial-input-0.1.0.tgz',
    lockKey: 'node_modules/@agentic-graph/apple-spatial-input',
    packageName: '@agentic-graph/apple-spatial-input',
    sha256: 'ed1fe56f0dab852af6077b23e279483fa1463b5af9a82e3f4aa6270df3f60d26',
    requiredText: [
      'agentic-graph.flight-model/v1',
      '@agentic-graph/apple-spatial-input',
    ],
  },
  {
    archive: '../vendor/grph-shared-0.0.0.tgz',
    lockKey: 'node_modules/grph-shared',
    packageName: 'grph-shared',
    sha256: '8958f49f87208e6a0f89c573d7e88d3e96036a0b04a9ae590eff420c38492956',
    requiredText: [
      'agentic-graph.inspect_game_os',
      'agentic-graph.control_local_world',
      'agentic-graph.game-os-world/v1',
      'openGameOsIndexedDbContinuityStore',
      'agenticgraph-game-os',
    ],
  },
] as const) {
  test(`${dependency.archive} is canonical, snapshot-bound, and contains no retired identity`, () => {
    const archiveBytes = readFileSync(new URL(dependency.archive, import.meta.url))
    const expectedIntegrity = packageLock.packages?.[dependency.lockKey]?.integrity
    const actualIntegrity = `sha512-${createHash('sha512').update(archiveBytes).digest('base64')}`
    const actualSha256 = createHash('sha256').update(archiveBytes).digest('hex')
    const tarBytes = gunzipSync(archiveBytes)
    const members = unpackTar(tarBytes)
    const packageManifest = members.find(member => member.name === 'package/package.json')

    assert.equal(actualIntegrity, expectedIntegrity)
    assert.equal(actualSha256, dependency.sha256)
    assert.ok(packageManifest, 'archive must contain package/package.json')
    const manifest = JSON.parse(packageManifest.payload.toString('utf8'))
    assert.equal(manifest.name, dependency.packageName)
    if (dependency.packageName === 'grph-shared') {
      assert.deepEqual(Object.keys(manifest.exports).sort(), ['./game-os', './game-os/index'])
      assert.deepEqual(manifest.dependencies ?? {}, {})
      assert.deepEqual(manifest.peerDependencies ?? {}, {})
      assert.deepEqual(manifest.source, {
        repository: 'github.com/huijoohwee/agentic-graph', revision: '541cc3d9efe53b92097c1984c2f41f6cc31868c7',
        path: 'grph-shared/src/game-os/index.ts', sha256: '83901279c5b2e8b7c0c7a08c93440c67e72052bba0edb37432d701af7d314d3e',
      })
      for (const member of members) assert.match(member.name,
        /^package\/(?:package\.json|ASSET-LICENSES\.md|dist\/(?:game-os\/[a-zA-Z]+|hash\/stringHash)\.(?:js|d\.ts))$/u)
    }

    assertCanonicalArchiveText(dependency.archive, 'archive filename contains a retired identity')
    assertCanonicalArchiveText(tarBytes.toString('latin1'), 'raw tar payload contains a retired identity')
    for (const member of members) {
      assertCanonicalArchiveText(member.name, `tar member name is not canonical: ${member.name}`)
      assertCanonicalArchiveText(
        member.payload.toString('latin1'),
        `tar member content is not canonical: ${member.name}`,
      )
    }

    const archiveText = tarBytes.toString('latin1')
    for (const requiredText of dependency.requiredText) assert.match(archiveText, new RegExp(requiredText.replaceAll('.', '\\.')))
  })
}

test('narrow spatial policy archive binds the exact Graph source at the same revision as the Game OS package', () => {
  const bytes = readFileSync(new URL('../vendor/agentic-graph-spatial-review-0.1.0.tgz', import.meta.url))
  assert.equal(`sha512-${createHash('sha512').update(bytes).digest('base64')}`, packageLock.packages?.['node_modules/@agentic-graph/spatial-review']?.integrity)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), 'ee3847a40c5017f157ae6864c61f819782a42f8658d1a642b86e29828a288b42')
  const members = unpackTar(gunzipSync(bytes))
  assert.deepEqual(members.map(row => row.name).sort(), ['package/index.d.ts', 'package/index.js', 'package/package.json'])
  const manifest = JSON.parse(members.find(row => row.name === 'package/package.json')!.payload.toString('utf8'))
  assert.equal(manifest.name, '@agentic-graph/spatial-review')
  assert.equal(manifest.version, '0.1.0')
  assert.deepEqual(manifest.source, {
    repository: 'github.com/huijoohwee/agentic-graph', revision: '541cc3d9efe53b92097c1984c2f41f6cc31868c7',
    path: 'grph-shared/src/spatial-review/index.ts', sha256: '9790bdedde321b3f2bb7cb46fd8bcdebf5b22e3516491d7debc9ef4fc690cafc',
  })
  assert.deepEqual(manifest.dependencies ?? {}, {})
  assert.deepEqual(manifest.scripts ?? {}, {})
  assertCanonicalArchiveText(gunzipSync(bytes).toString('latin1'), 'spatial policy archive identity')
})
