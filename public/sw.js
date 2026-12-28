self.onpush = (e) => {
  const { title, body } = e.data.json()
  e.waitUntil(self.registration.showNotification(title, { body, icon: '/icon.png' }))
}
self.onnotificationclick = (e) => {
  e.notification.close()
  e.waitUntil(clients.openWindow('/'))
}
