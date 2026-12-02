import { defineConfig, loadEnv } from 'vite'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const GAME_BASE_PATH = '/gamexr/'
const FLIGHT_ENTRY = 'games/spatial-flight-lab/index.html'
const DIRECTORY_ALIASES: Record<string, string> = {
  '/gamexr/flight': '/gamexr/games/spatial-flight-lab/',
  '/gamexr/flight/': '/gamexr/games/spatial-flight-lab/',
  '/gamexr/huhou': '/gamexr/games/huhou/',
  '/gamexr/huhou/': '/gamexr/games/huhou/',
  '/gamexr/games/spatial-flight-lab': '/gamexr/games/spatial-flight-lab/',
}
const SERVICE_WORKER_BUILD_DIGEST_PLACEHOLDER = '__GAME_XR_PRECACHE_BUILD_DIGEST__'
const PRECACHE_STATIC_FILES = [
  ['manifest.webmanifest', 'manifest'],
  ['icons/gamexr.svg', 'icon'],
  ['.well-known/runtime-readiness.json', 'readiness'],
  ['llms.txt', 'agent-discovery'],
  ['schemas/default-scene.json', 'contract'],
  ['schemas/gamexr.scene.schema.json', 'contract'],
  ['schemas/apple-spatial-input.schema.json', 'contract'],
  ['games/huhou/index.html', 'document'],
  ['games/huhou/assets/huhou.css', 'style'],
  ['games/huhou/assets/huhou.js', 'script'],
  ['games/huhou/assets/character-sheet.jpg', 'image'],
  ['games/huhou/assets/hero.jpg', 'image'],
  ['games/huhou/assets/logo.jpg', 'image'],
] as const

function contentBytes(source: string | Uint8Array): Uint8Array {
  return typeof source === 'string' ? new TextEncoder().encode(source) : source
}

function sha256(source: string | Uint8Array): string {
  return createHash('sha256').update(contentBytes(source)).digest('hex')
}

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, process.cwd(), 'VITE_')
  const apex = mode === 'apex' || environment.VITE_APEX_ROOT_ALIAS === '1'
  const base = apex ? '/' : environment.VITE_BASE_PATH || GAME_BASE_PATH
  const serviceWorkerEnabled = base !== '/'
  const input: Record<string, string> = apex
    ? { index: resolve(import.meta.dirname, FLIGHT_ENTRY) }
    : {
        directory: resolve(import.meta.dirname, 'index.html'),
        spatialFlightLab: resolve(import.meta.dirname, FLIGHT_ENTRY),
      }

  return {
    base,
    plugins: [
      {
        name: 'gamexr-directory-aliases',
        configureServer(server) {
          server.middlewares.use((request, response, next) => {
            const path = request.url?.split('?')[0] ?? ''
            const target = DIRECTORY_ALIASES[path]
            if (!target) {
              next()
              return
            }
            response.statusCode = 301
            response.setHeader('Location', target)
            response.end()
          })
        },
      },
      {
        name: 'gamexr-apex-flight-index',
        apply: 'build',
        enforce: 'post',
        generateBundle(_options, bundle) {
          if (!apex) return
          const flight = Object.values(bundle).find((item) =>
            item.type === 'asset' && item.fileName.endsWith('spatial-flight-lab/index.html'))
          if (flight && flight.type === 'asset') {
            flight.fileName = 'index.html'
            return
          }
          if (!bundle['index.html']) {
            throw new Error(`Apex build is missing the Spatial Flight Lab entry. Found: ${Object.keys(bundle).join(', ')}`)
          }
        },
      },
      {
        name: 'gamexr-shared-contracts',
        generateBundle() {
          for (const filename of ['default-scene.json', 'gamexr.scene.schema.json']) {
            this.emitFile({
              type: 'asset',
              fileName: `schemas/${filename}`,
              source: readFileSync(resolve(import.meta.dirname, 'shared', filename), 'utf8'),
            })
          }
          this.emitFile({
            type: 'asset',
            fileName: 'schemas/apple-spatial-input.schema.json',
            source: readFileSync(resolve(
              import.meta.dirname,
              'node_modules/@agentic-graph/apple-spatial-input/schema/apple-spatial-input-profile.v1.schema.json',
            ), 'utf8'),
          })
        },
      },
      {
        name: 'gamexr-precache-manifest',
        enforce: 'post',
        writeBundle: {
          order: 'post',
          handler(options, bundle) {
            if (!options.dir) throw new Error('GameXR requires a directory build output.')
            const outputDirectory = resolve(options.dir)
            const entries = new Map<string, { path: string; bytes: number; sha256: string; kind: string }>()
            const addEntry = (path: string, kind: string) => {
              const bytes = readFileSync(resolve(outputDirectory, path))
              entries.set(path, { path, bytes: bytes.byteLength, sha256: sha256(bytes), kind })
            }

            for (const output of Object.values(bundle)) {
              if (output.type === 'asset' && output.fileName.endsWith('.html')) {
                addEntry(output.fileName, 'document')
                continue
              }
              if (!/\.(?:css|js)$/u.test(output.fileName)) continue
              const kind = output.fileName.endsWith('.css')
                ? 'style'
                : output.type === 'chunk' && output.isDynamicEntry ? 'dynamic-script' : 'script'
              addEntry(output.fileName, kind)
            }

            for (const [outputPath, kind] of PRECACHE_STATIC_FILES) {
              addEntry(outputPath, kind)
            }

            const sortedEntries = [...entries.values()].sort((left, right) => left.path.localeCompare(right.path))
            const digestInput = [base, ...sortedEntries.map((entry) => `${entry.path}\0${entry.bytes}\0${entry.sha256}`)].join('\n')
            const manifest = {
              schema: 'gamexr-precache/v1',
              basePath: base,
              serviceWorkerRegistrationEnabled: serviceWorkerEnabled,
              buildDigest: sha256(digestInput),
              entries: sortedEntries,
            }
            writeFileSync(
              resolve(outputDirectory, 'precache-manifest.json'),
              `${JSON.stringify(manifest, null, 2)}\n`,
            )

            const serviceWorkerPath = resolve(outputDirectory, 'sw.js')
            const serviceWorkerSource = readFileSync(serviceWorkerPath, 'utf8')
            if (serviceWorkerSource.split(SERVICE_WORKER_BUILD_DIGEST_PLACEHOLDER).length !== 2) {
              throw new Error('GameXR service worker must contain exactly one build-digest placeholder.')
            }
            writeFileSync(
              serviceWorkerPath,
              serviceWorkerSource.replace(SERVICE_WORKER_BUILD_DIGEST_PLACEHOLDER, manifest.buildDigest),
            )
          },
        },
      },
    ],
    resolve: {
      alias: [{
        find: /^three$/,
        replacement: resolve(import.meta.dirname, 'node_modules', 'three', 'src', 'Three.js'),
      }],
    },
    appType: 'spa',
    build: {
      target: ['es2022', 'safari18'],
      outDir: apex ? 'dist/apex' : 'dist/gamexr',
      assetsDir: 'assets',
      emptyOutDir: true,
      sourcemap: false,
      reportCompressedSize: true,
      chunkSizeWarningLimit: 500,
      rolldownOptions: {
        input,
        output: {
          manualChunks(moduleId) {
            if (moduleId.includes('/node_modules/three/src/renderers/')) return 'three-renderer'
            if (moduleId.includes('/node_modules/three/src/animation/')) return 'three-animation'
            if (moduleId.includes('/node_modules/three/src/loaders/') || moduleId.includes('/node_modules/three/src/textures/')) return 'three-assets'
            if (moduleId.includes('/node_modules/three/src/')) return 'three-core'
            return null
          },
        },
      },
    },
    define: {
      __GAME_XR_BASE_PATH__: JSON.stringify(base),
      __GAME_XR_SERVICE_WORKER_ENABLED__: JSON.stringify(serviceWorkerEnabled),
      __GAME_XR_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0'),
    },
    server: {
      host: '127.0.0.1',
    },
    preview: {
      host: '127.0.0.1',
    },
  }
})
