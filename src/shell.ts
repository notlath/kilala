const ownsCache = (name: string) => name.startsWith('kilala-shell-')

function ownsWorker(registration: ServiceWorkerRegistration) {
  const worker = registration.active ?? registration.waiting ?? registration.installing
  return worker?.scriptURL === new URL('/sw.js', location.origin).href
}

async function install() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const current = await navigator.serviceWorker.getRegistration('/')
  if (current && !ownsWorker(current)) return
  const { active } = await navigator.serviceWorker.register('/sw.js')
  if (!active) return
  // While another tab is open, registering after an erase revives the old worker without its install step.
  await new Promise<void>(resolve => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => resolve()
    active.postMessage('restore', [channel.port2])
  })
}

const started = install().catch(() => {})

// An install can still be populating Cache Storage when the user confirms deletion.
async function pendingWorker() {
  await started
  const current = await navigator.serviceWorker.getRegistration('/')
  if (!current || !ownsWorker(current)) return
  const installing = current.installing
  if (installing?.state === 'installing') {
    await new Promise<void>(resolve => installing.addEventListener('statechange', () => resolve(), { once: true }))
  }
  return current
}

export async function removeShell() {
  if ('serviceWorker' in navigator) {
    const settled = new Promise<ServiceWorkerRegistration | undefined>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Install still pending')), 4000)
      pendingWorker().then(resolve, reject).finally(() => clearTimeout(timeout))
    })
    await (await settled)?.unregister()
    const current = await navigator.serviceWorker.getRegistration('/')
    if (current && ownsWorker(current)) throw new Error('Worker remains')
  }
  if (!('caches' in window)) return
  const names = (await caches.keys()).filter(ownsCache)
  await Promise.all(names.map(name => caches.delete(name)))
  if ((await caches.keys()).some(ownsCache)) throw new Error('Offline copy remains')
}
