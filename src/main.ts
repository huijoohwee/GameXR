import './styles.css'
import { GameOsModeRegistry } from 'grph-shared/game-os/index'
import { getDefaultSceneManifest, validateSceneManifest } from './config/manifest.ts'
import type { SceneManifest } from './config/types.ts'
import { installWebMcpBridge } from './mcp/WebMcpBridge.ts'
import { GAME_XR_WEB_MCP_TOOLS } from './mcp/contracts.ts'
import { GameRuntime } from './runtime/GameRuntime.ts'
import { LocalDatabase } from './storage/LocalDatabase.ts'
import { AppController } from './ui/AppController.ts'
import { PersistentStrategyController } from './ui/PersistentStrategyController.ts'
import { registerOfflineShell } from './offline-shell.ts'
import { createGameXrPageHideCleanup, renderShell } from './ui/shell.ts'

const PERSISTENT_STRATEGY_ENABLED = import.meta.env.VITE_GAME_XR_PERSISTENT_STRATEGY_ENABLED !== '0'
export const GAME_XR_FLIGHT_MODE_IDENTITY = 'gamexr-flight' as const
export const GAME_XR_FLIGHT_WORLD_SCHEMA = 'gamexr.flight-runtime/v1' as const

async function loadInitialManifest(database: LocalDatabase): Promise<{ manifest: SceneManifest; warning?: string }> {
  const activeSceneId = await database.getActiveSceneId()
  if (activeSceneId) {
    const stored = await database.getScene(activeSceneId)
    if (stored) {
      const validation = validateSceneManifest(stored)
      if (validation.ok) return { manifest: validation.value }
      return {
        manifest: getDefaultSceneManifest(),
        warning: `Saved scene “${activeSceneId}” failed validation and was preserved without activation.`,
      }
    }
  }
  const manifest = getDefaultSceneManifest()
  await database.saveScene(manifest)
  return { manifest }
}

async function boot(): Promise<void> {
  const root = document.getElementById('app')
  if (!root) throw new Error('GameXR application root is missing.')
  const canvas = renderShell(root, {
    persistentStrategyEnabled: PERSISTENT_STRATEGY_ENABLED,
    basePath: __GAME_XR_BASE_PATH__,
  })
  const database = new LocalDatabase()
  const { manifest, warning } = await loadInitialManifest(database)
  const modeRegistry = PERSISTENT_STRATEGY_ENABLED ? new GameOsModeRegistry() : null
  const claimFlightSurface = () => {
    if (modeRegistry?.inspectSurface()?.identity !== GAME_XR_FLIGHT_MODE_IDENTITY) {
      modeRegistry?.activate(GAME_XR_FLIGHT_MODE_IDENTITY, null)
    }
  }
  const runtime = new GameRuntime(canvas, manifest, database, claimFlightSurface)
  const unregisterFlightMode = modeRegistry?.registerMode({
    identity: GAME_XR_FLIGHT_MODE_IDENTITY,
    worldSchema: GAME_XR_FLIGHT_WORLD_SCHEMA,
    persistence: { continuity: 'none', lease: 'none' },
    surface: { overlayKind: 'gameplay' },
    adaptInput: () => ({}),
    createOverlay: () => ({ overlayId: 'gamexr:flight', overlayKind: 'gameplay' }),
    exit: () => runtime.pause(),
  }) ?? null
  await runtime.initialize()
  const strategy = modeRegistry
    ? await PersistentStrategyController.create(runtime, modeRegistry)
    : null
  document.documentElement.dataset.gamexrPersistentStrategy = strategy ? 'enabled' : 'disabled'
  strategy?.initialize()
  const controller = new AppController(runtime, database)
  await controller.initialize()
  const openPanel = async (button: HTMLButtonElement, load: () => Promise<void>): Promise<void> => {
    button.disabled = true
    try {
      // The game loop has already stopped when pausing fails to draw its last frame, so the panel may open.
      try { runtime.pause() } catch (error) { console.error('[GameXR] paused frame failed:', error) }
      await load()
    } catch (error) {
      console.error(`[GameXR] ${button.textContent} panel failed:`, error)
      const status = document.getElementById('stage-status')
      if (status) status.textContent = `The ${button.textContent} panel could not open. Reload the page and try again.`
    } finally { button.disabled = false }
  }
  let dronePanel: import('./drone/DronePanel.ts').DronePanel | null = null
  const droneButton = document.createElement('button')
  droneButton.className = 'icon-button'
  droneButton.type = 'button'
  droneButton.id = 'open-drone'
  droneButton.textContent = 'Drone'
  document.getElementById('open-config')?.before(droneButton)
  droneButton.addEventListener('click', () => {
    if (!dronePanel?.open) void openPanel(droneButton, async () => {
      const { DronePanel } = await import('./drone/DronePanel.ts')
      dronePanel = new DronePanel()
    })
  })
  let diagnosticsPanel: import('./drone/diagnostics/DiagnosticsPanel.ts').DiagnosticsPanel | null = null
  const diagnosticsButton = document.createElement('button')
  diagnosticsButton.className = 'icon-button'; diagnosticsButton.id = 'open-diagnostics'
  diagnosticsButton.textContent = 'Diagnostics'; diagnosticsButton.type = 'button'
  droneButton.after(diagnosticsButton)
  diagnosticsButton.addEventListener('click', () => {
    if (!diagnosticsPanel?.open) void openPanel(diagnosticsButton, async () => {
      const { DiagnosticsPanel } = await import('./drone/diagnostics/DiagnosticsPanel.ts')
      diagnosticsPanel = new DiagnosticsPanel()
    })
  })
  const entryParams = new URL(location.href).searchParams
  if (entryParams.get('drone') === '1') droneButton.click()
  else if (entryParams.get('diagnostics') === '1') diagnosticsButton.click()
  const bridge = installWebMcpBridge(runtime, strategy?.tools ?? [], {
    persistentStrategyEnabled: Boolean(strategy),
  })
  const controlTool = bridge.tools.find((tool) => tool.name === GAME_XR_WEB_MCP_TOOLS.control)
  if (!controlTool) throw new Error('GameXR control tool was not installed.')

  window.gameXR = {
    version: __GAME_XR_VERSION__,
    basePath: __GAME_XR_BASE_PATH__,
    tools: bridge.tools,
    inspect: () => ({ runtime: runtime.inspect(), manifest: runtime.manifest }),
    control: (input) => controlTool.execute(input),
  }
  document.documentElement.dataset.gamexrVersion = __GAME_XR_VERSION__
  const toolOutput = document.getElementById('webmcp-tools')
  if (toolOutput) toolOutput.textContent = bridge.tools.map((tool) => tool.name).join(' · ')
  if (warning) {
    const status = document.getElementById('stage-status')
    if (status) status.textContent = warning
  }
  await registerOfflineShell()

  window.addEventListener('pagehide', createGameXrPageHideCleanup({
    disposeController: () => { diagnosticsPanel?.dispose(); dronePanel?.dispose(); controller.dispose() },
    disposeBridge: () => bridge.dispose(),
    disposeStrategy: () => strategy?.dispose() ?? Promise.resolve(),
    disposeRuntime: () => {
      unregisterFlightMode?.()
      return runtime.dispose()
    },
    reportFailure: (error: unknown) => console.error('[GameXR] shutdown failed:', error),
  }))
}

void boot().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'GameXR failed to start.'
  document.documentElement.dataset.gamexrRuntime = 'blocked'
  const status = document.getElementById('stage-status')
  if (status) status.textContent = message
  else document.body.textContent = message
  console.error('[GameXR] startup blocked:', error)
})
