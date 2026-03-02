// ============================================================
// PoolCRM — Service Worker pour notifications push
// ============================================================

const CACHE_NAME = "poolcrm-v1";

// Install — cache les ressources essentielles
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

// Activate — nettoie les anciens caches
self.addEventListener("activate", (event) => {
  event.waitUntil(clients.claim());
});

// Push notification reçue
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "PoolCRM";
  const options = {
    body: data.body || "Vous avez une notification",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: data.tag || "poolcrm-notif",
    data: {
      url: data.url || "/",
      taskId: data.taskId,
      projectId: data.projectId,
    },
    actions: [
      { action: "open", title: "Ouvrir" },
      { action: "snooze", title: "Snooze 1h" },
    ],
    vibrate: [200, 100, 200],
    requireInteraction: true,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Clic sur la notification
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};

  if (event.action === "snooze") {
    // Snooze 1h : envoie un message au client pour replanifier
    event.waitUntil(
      clients.matchAll({ type: "window" }).then((windowClients) => {
        for (const client of windowClients) {
          client.postMessage({
            type: "SNOOZE_TASK",
            taskId: data.taskId,
            minutes: 60,
          });
        }
      })
    );
    return;
  }

  // Ouvrir l'app sur la bonne page
  const urlToOpen = data.projectId
    ? `/projects/${data.projectId}`
    : data.url || "/";

  event.waitUntil(
    clients.matchAll({ type: "window" }).then((windowClients) => {
      // Focus si déjà ouvert
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin)) {
          client.navigate(urlToOpen);
          return client.focus();
        }
      }
      // Sinon ouvrir une nouvelle fenêtre
      return clients.openWindow(urlToOpen);
    })
  );
});

// Message du client (pour planifier des notifications locales)
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SCHEDULE_NOTIFICATION") {
    const { title, body, scheduledAt, tag, taskId, projectId } = event.data;
    const delay = new Date(scheduledAt).getTime() - Date.now();
    if (delay > 0) {
      setTimeout(() => {
        self.registration.showNotification(title, {
          body,
          icon: "/icon-192.png",
          badge: "/icon-192.png",
          tag: tag || `task-${taskId}`,
          data: { url: "/", taskId, projectId },
          actions: [
            { action: "open", title: "Ouvrir" },
            { action: "snooze", title: "Snooze 1h" },
          ],
          vibrate: [200, 100, 200],
          requireInteraction: true,
        });
      }, delay);
    }
  }

  if (event.data && event.data.type === "CHECK_TASKS_NOW") {
    // Force check — le client envoie les tâches à notifier
    const tasks = event.data.tasks || [];
    for (const task of tasks) {
      self.registration.showNotification(task.title, {
        body: task.body,
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: `task-${task.id}`,
        data: { url: "/", taskId: task.id, projectId: task.projectId },
        actions: [
          { action: "open", title: "Ouvrir" },
          { action: "snooze", title: "Snooze 1h" },
        ],
        vibrate: [200, 100, 200],
        requireInteraction: true,
      });
    }
  }
});
