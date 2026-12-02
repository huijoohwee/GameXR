import registry from '../../shared/games/registry.json' with { type: 'json' }
import './directory.css'
import { registerOfflineShell } from '../offline-shell.ts'

type DirectoryGame = {
  slug: string
  title: string
  kind: string
  canonicalRoute: string
  summary: string
}

const games = registry.entries as DirectoryGame[]

function text(value: string): string {
  return value.replace(/[&<>"]/gu, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
  })[character] ?? character)
}

function kindLabel(kind: string): string {
  if (kind === 'runtime') return 'Flight'
  if (kind === 'static') return 'Bestiary'
  return 'Game'
}

function renderDirectory(root: HTMLElement): void {
  const cards = games.map((game) => `
    <li>
      <a class="game-card" href="${text(game.canonicalRoute)}">
        <small>${text(kindLabel(game.kind))}</small>
        <strong>${text(game.title)}</strong>
        <p>${text(game.summary)}</p>
      </a>
    </li>
  `).join('')
  root.innerHTML = `
    <section class="directory" aria-labelledby="directory-title">
      <header class="directory-header">
        <img src="${__GAME_XR_BASE_PATH__}icons/gamexr.svg" alt="" width="42" height="42" />
        <div>
          <h1 id="directory-title">GameXR</h1>
          <p>Local games. Spatial Flight Lab is the flight runtime.</p>
        </div>
      </header>
      <ul class="game-list">${cards}</ul>
      <p class="directory-status" id="offline-status">Installable after production build</p>
    </section>
  `
  root.setAttribute('aria-busy', 'false')
}

async function boot(): Promise<void> {
  const root = document.getElementById('app')
  if (!root) throw new Error('GameXR directory root is missing.')
  renderDirectory(root)
  await registerOfflineShell()
}

void boot().catch((error: unknown) => {
  const root = document.getElementById('app')
  const message = error instanceof Error ? error.message : 'GameXR directory failed to open.'
  if (root) {
    root.textContent = message
    root.setAttribute('aria-busy', 'false')
  }
  console.error('[GameXR] directory blocked:', error)
})
