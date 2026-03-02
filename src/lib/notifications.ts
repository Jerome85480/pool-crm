// ============================================================
// PoolCRM — Système de notifications locales
// Vérifie périodiquement les tâches échues et envoie des
// notifications push sur le téléphone via le Service Worker.
// ============================================================

import { getTasks, getProjects, snoozeTask } from "@/lib/store";
import { isToday, isOverdue, clientFullName } from "@/lib/utils";
import { PROJECT_TYPE_LABELS } from "@/types";

// --- Permission & Registration ---

export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const result = await Notification.requestPermission();
  return result === "granted";
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (!("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register("/sw.js");
    return reg;
  } catch (err) {
    console.error("SW registration failed:", err);
    return null;
  }
}

// --- Notification Checker ---

// Clé localStorage pour tracker les notifs déjà envoyées aujourd'hui
const SENT_KEY = "pool_crm_notifs_sent";

function getSentToday(): Set<string> {
  if (typeof window === "undefined") return new Set();
  const today = new Date().toISOString().split("T")[0];
  const raw = localStorage.getItem(SENT_KEY);
  if (!raw) return new Set();
  const data = JSON.parse(raw);
  if (data.date !== today) return new Set();
  return new Set(data.ids || []);
}

function markSent(id: string): void {
  const today = new Date().toISOString().split("T")[0];
  const sent = getSentToday();
  sent.add(id);
  localStorage.setItem(SENT_KEY, JSON.stringify({ date: today, ids: [...sent] }));
}

export function checkAndNotify(): void {
  if (typeof window === "undefined") return;
  if (Notification.permission !== "granted") return;

  const sent = getSentToday();
  const tasks = getTasks().filter((t) => t.status !== "done");
  const now = new Date();
  const notifs: Array<{ id: string; title: string; body: string; projectId: string }> = [];

  for (const task of tasks) {
    const taskDate = new Date(task.due_date);
    const notifId = `task-${task.id}-${now.toISOString().split("T")[0]}`;

    // Skip si déjà notifié aujourd'hui
    if (sent.has(notifId)) continue;

    // Snooze actif — ne pas notifier
    if (task.snooze_until && new Date(task.snooze_until) > now) continue;

    // Tâche échue ou du jour
    if (taskDate <= now || isToday(task.due_date)) {
      const project = task.project;
      const clientName = project?.client ? clientFullName(project.client) : "";
      const projectType = project ? PROJECT_TYPE_LABELS[project.type] : "";

      let body = "";
      if (isOverdue(task.due_date) && !isToday(task.due_date)) {
        body = `EN RETARD — ${clientName} — ${projectType}`;
      } else {
        body = `${clientName} — ${projectType}`;
      }

      notifs.push({
        id: notifId,
        title: task.title,
        body,
        projectId: task.project_id,
      });
    }
  }

  // Alerte projets sans prochaine action
  const projects = getProjects().filter(
    (p) => p.stage !== "termine" && p.stage !== "perdu" && !p.next_action_date
  );
  for (const p of projects) {
    const notifId = `no-action-${p.id}-${now.toISOString().split("T")[0]}`;
    if (sent.has(notifId)) continue;
    const clientName = p.client ? clientFullName(p.client) : "Projet";
    notifs.push({
      id: notifId,
      title: `${clientName} — Aucune prochaine action`,
      body: `Le projet ${PROJECT_TYPE_LABELS[p.type]} n'a pas de prochaine action définie`,
      projectId: p.id,
    });
  }

  // Envoyer les notifications
  if (notifs.length === 0) return;

  // Via Service Worker si dispo
  if (navigator.serviceWorker?.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: "CHECK_TASKS_NOW",
      tasks: notifs.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        projectId: n.projectId,
      })),
    });
  } else {
    // Fallback — Notification API directe
    for (const n of notifs) {
      new Notification(n.title, {
        body: n.body,
        icon: "/icon-192.png",
        tag: n.id,
      });
    }
  }

  // Marquer comme envoyées
  for (const n of notifs) {
    markSent(n.id);
  }
}

// --- Listener pour les snooze depuis le SW ---

export function listenForSnoozeMessages(onRefresh: () => void): () => void {
  if (!("serviceWorker" in navigator)) return () => {};

  const handler = (event: MessageEvent) => {
    if (event.data?.type === "SNOOZE_TASK" && event.data.taskId) {
      const until = new Date(Date.now() + (event.data.minutes || 60) * 60 * 1000).toISOString();
      snoozeTask(event.data.taskId, until);
      onRefresh();
    }
  };

  navigator.serviceWorker.addEventListener("message", handler);
  return () => navigator.serviceWorker.removeEventListener("message", handler);
}

// --- Intervalle de vérification ---

let checkInterval: ReturnType<typeof setInterval> | null = null;

export function startNotificationChecker(): void {
  if (checkInterval) return;
  // Vérifier immédiatement
  checkAndNotify();
  // Puis toutes les 5 minutes
  checkInterval = setInterval(checkAndNotify, 5 * 60 * 1000);
}

export function stopNotificationChecker(): void {
  if (checkInterval) {
    clearInterval(checkInterval);
    checkInterval = null;
  }
}
