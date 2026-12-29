// Vetzora notification service worker. It does not cache app assets, so deployments
// still update immediately through the versioned build files.
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

function askOpenClientsToCheck() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    for (const client of clients) client.postMessage({ type: 'VETZORA_CHECK_REMINDERS' })
  })
}

self.addEventListener('message', (event) => {
  if (event.data?.type === 'VETZORA_CHECK_REMINDERS') {
    event.waitUntil(askOpenClientsToCheck())
  }
})

// Periodic background sync is used when the browser supports it; open tabs also
// run the same check on focus, visibility change, reconnect and a minute timer.
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'vetzora-reminders') event.waitUntil(askOpenClientsToCheck())
})

self.addEventListener('sync', (event) => {
  if (event.tag === 'vetzora-reminders') event.waitUntil(askOpenClientsToCheck())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = event.notification.data?.url || './'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          await client.focus()
          if ('navigate' in client) {
            try { await client.navigate(target) } catch { /* keep the focused tab */ }
          }
          return
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(target)
    }),
  )
})
