const SERVICE_WORKER_READY_TIMEOUT_MILLISECONDS = 15_000

export async function registerOfflineShell(): Promise<void> {
  const output = document.getElementById('offline-status')
  const updateConnectivity = () => {
    if (!output) return
    output.textContent = navigator.onLine ? 'Online · local runtime' : 'Offline · local runtime'
  }
  window.addEventListener('online', updateConnectivity)
  window.addEventListener('offline', updateConnectivity)
  updateConnectivity()

  if (!__GAME_XR_SERVICE_WORKER_ENABLED__) {
    if (import.meta.env.PROD && output) output.textContent = 'Online · local runtime · Apex cache disabled'
    return
  }
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  try {
    await navigator.serviceWorker.register(`${__GAME_XR_BASE_PATH__}sw.js`, { scope: __GAME_XR_BASE_PATH__ })
    let timeout = 0
    try {
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<never>((_, reject) => {
          timeout = window.setTimeout(
            () => reject(new Error('The verified offline cache did not become ready in time.')),
            SERVICE_WORKER_READY_TIMEOUT_MILLISECONDS,
          )
        }),
      ])
    } finally {
      window.clearTimeout(timeout)
    }
    if (output) output.textContent = 'Offline shell ready'
  } catch (error) {
    if (output) output.textContent = error instanceof Error ? `Offline shell blocked: ${error.message}` : 'Offline shell blocked'
  }
}
