// ============================================================
// Pool CRM — Local JSON Store (MVP without Supabase)
// Stores data in localStorage for instant MVP, migrates to
// Supabase later by swapping this file.
// ============================================================

import {
  Client,
  Project,
  Activity,
  Task,
  Attachment,
  MessageTemplate,
  PipelineStage,
  TaskStatus,
} from "@/types";

const STORAGE_KEYS = {
  clients: "pool_crm_clients",
  projects: "pool_crm_projects",
  activities: "pool_crm_activities",
  tasks: "pool_crm_tasks",
  attachments: "pool_crm_attachments",
  templates: "pool_crm_templates",
} as const;

function generateId(): string {
  return crypto.randomUUID();
}

function now(): string {
  return new Date().toISOString();
}

function getAll<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
}

function saveAll<T>(key: string, data: T[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(data));
}

// --- Clients ---

export function getClients(): Client[] {
  return getAll<Client>(STORAGE_KEYS.clients).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function getClient(id: string): Client | undefined {
  return getAll<Client>(STORAGE_KEYS.clients).find((c) => c.id === id);
}

export function createClient(data: Omit<Client, "id" | "user_id" | "created_at" | "updated_at">): Client {
  const client: Client = {
    ...data,
    id: generateId(),
    user_id: "local",
    created_at: now(),
    updated_at: now(),
  };
  const all = getAll<Client>(STORAGE_KEYS.clients);
  all.push(client);
  saveAll(STORAGE_KEYS.clients, all);
  return client;
}

export function updateClient(id: string, data: Partial<Client>): Client | undefined {
  const all = getAll<Client>(STORAGE_KEYS.clients);
  const idx = all.findIndex((c) => c.id === id);
  if (idx === -1) return undefined;
  all[idx] = { ...all[idx], ...data, updated_at: now() };
  saveAll(STORAGE_KEYS.clients, all);
  return all[idx];
}

export function deleteClient(id: string): boolean {
  const all = getAll<Client>(STORAGE_KEYS.clients);
  const filtered = all.filter((c) => c.id !== id);
  if (filtered.length === all.length) return false;
  saveAll(STORAGE_KEYS.clients, filtered);
  return true;
}

// Suppression en cascade: client + tous ses projets + tâches + activités + PJ
export function deleteClientCascade(clientId: string): boolean {
  // Récupère les IDs des projets du client
  const projectIds = getAll<Project>(STORAGE_KEYS.projects)
    .filter((p) => p.client_id === clientId)
    .map((p) => p.id);

  // Supprime activités, tâches, PJ des projets
  for (const key of [STORAGE_KEYS.activities, STORAGE_KEYS.tasks, STORAGE_KEYS.attachments]) {
    const all = getAll<any>(key);
    saveAll(key, all.filter((item: any) => !projectIds.includes(item.project_id)));
  }

  // Supprime les projets
  saveAll(
    STORAGE_KEYS.projects,
    getAll<Project>(STORAGE_KEYS.projects).filter((p) => p.client_id !== clientId)
  );

  // Supprime le client
  return deleteClient(clientId);
}

// --- Projects ---

export function getProjects(): Project[] {
  const projects = getAll<Project>(STORAGE_KEYS.projects);
  const clients = getAll<Client>(STORAGE_KEYS.clients);
  return projects
    .map((p) => ({ ...p, client: clients.find((c) => c.id === p.client_id) }))
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
}

export function getProject(id: string): (Project & { client?: Client }) | undefined {
  const projects = getAll<Project>(STORAGE_KEYS.projects);
  const clients = getAll<Client>(STORAGE_KEYS.clients);
  const p = projects.find((p) => p.id === id);
  if (!p) return undefined;
  return { ...p, client: clients.find((c) => c.id === p.client_id) };
}

export function getProjectsByClient(clientId: string): Project[] {
  return getAll<Project>(STORAGE_KEYS.projects).filter((p) => p.client_id === clientId);
}

export function getProjectsByStage(stage: PipelineStage): Project[] {
  const projects = getAll<Project>(STORAGE_KEYS.projects).filter((p) => p.stage === stage);
  const clients = getAll<Client>(STORAGE_KEYS.clients);
  return projects.map((p) => ({
    ...p,
    client: clients.find((c) => c.id === p.client_id),
  }));
}

export function createProject(
  data: Omit<Project, "id" | "user_id" | "created_at" | "updated_at" | "client">
): Project {
  const project: Project = {
    ...data,
    id: generateId(),
    user_id: "local",
    created_at: now(),
    updated_at: now(),
  };
  const all = getAll<Project>(STORAGE_KEYS.projects);
  all.push(project);
  saveAll(STORAGE_KEYS.projects, all);
  return project;
}

export function updateProject(id: string, data: Partial<Project>): Project | undefined {
  const all = getAll<Project>(STORAGE_KEYS.projects);
  const idx = all.findIndex((p) => p.id === id);
  if (idx === -1) return undefined;
  all[idx] = { ...all[idx], ...data, updated_at: now() };
  saveAll(STORAGE_KEYS.projects, all);
  return all[idx];
}

export function deleteProject(id: string): boolean {
  const all = getAll<Project>(STORAGE_KEYS.projects);
  const filtered = all.filter((p) => p.id !== id);
  if (filtered.length === all.length) return false;
  saveAll(STORAGE_KEYS.projects, filtered);
  return true;
}

// --- Activities ---

export function getActivities(projectId: string): Activity[] {
  return getAll<Activity>(STORAGE_KEYS.activities)
    .filter((a) => a.project_id === projectId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function createActivity(
  data: Omit<Activity, "id" | "user_id" | "created_at">
): Activity {
  const activity: Activity = {
    ...data,
    id: generateId(),
    user_id: "local",
    created_at: now(),
  };
  const all = getAll<Activity>(STORAGE_KEYS.activities);
  all.push(activity);
  saveAll(STORAGE_KEYS.activities, all);
  return activity;
}

// --- Tasks ---

export function getTasks(): Task[] {
  const tasks = getAll<Task>(STORAGE_KEYS.tasks);
  const projects = getAll<Project>(STORAGE_KEYS.projects);
  return tasks
    .map((t) => ({ ...t, project: projects.find((p) => p.id === t.project_id) }))
    .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());
}

export function getTasksByProject(projectId: string): Task[] {
  return getAll<Task>(STORAGE_KEYS.tasks)
    .filter((t) => t.project_id === projectId)
    .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());
}

export function getTodayTasks(): Task[] {
  const today = new Date().toISOString().split("T")[0];
  const tasks = getTasks();
  return tasks.filter(
    (t) =>
      t.status !== "done" &&
      (t.due_date.startsWith(today) || new Date(t.due_date) < new Date(today + "T23:59:59"))
  );
}

export function createTask(
  data: Omit<Task, "id" | "user_id" | "created_at" | "completed_at" | "snooze_count" | "project">
): Task {
  const task: Task = {
    ...data,
    id: generateId(),
    user_id: "local",
    snooze_count: 0,
    created_at: now(),
  };
  const all = getAll<Task>(STORAGE_KEYS.tasks);
  all.push(task);
  saveAll(STORAGE_KEYS.tasks, all);
  return task;
}

export function updateTask(id: string, data: Partial<Task>): Task | undefined {
  const all = getAll<Task>(STORAGE_KEYS.tasks);
  const idx = all.findIndex((t) => t.id === id);
  if (idx === -1) return undefined;
  if (data.status === "done" && all[idx].status !== "done") {
    data.completed_at = now();
  }
  all[idx] = { ...all[idx], ...data };
  saveAll(STORAGE_KEYS.tasks, all);
  return all[idx];
}

export function snoozeTask(
  id: string,
  until: string
): Task | undefined {
  const all = getAll<Task>(STORAGE_KEYS.tasks);
  const idx = all.findIndex((t) => t.id === id);
  if (idx === -1) return undefined;
  all[idx].snooze_until = until;
  all[idx].due_date = until;
  all[idx].snooze_count += 1;
  saveAll(STORAGE_KEYS.tasks, all);
  return all[idx];
}

export function completeTask(id: string): Task | undefined {
  return updateTask(id, { status: "done" as TaskStatus });
}

// --- Attachments ---

export function getAttachments(projectId: string): Attachment[] {
  return getAll<Attachment>(STORAGE_KEYS.attachments)
    .filter((a) => a.project_id === projectId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function createAttachment(
  data: Omit<Attachment, "id" | "user_id" | "created_at">
): Attachment {
  const attachment: Attachment = {
    ...data,
    id: generateId(),
    user_id: "local",
    created_at: now(),
  };
  const all = getAll<Attachment>(STORAGE_KEYS.attachments);
  all.push(attachment);
  saveAll(STORAGE_KEYS.attachments, all);
  return attachment;
}

export function deleteAttachment(id: string): boolean {
  const all = getAll<Attachment>(STORAGE_KEYS.attachments);
  const filtered = all.filter((a) => a.id !== id);
  if (filtered.length === all.length) return false;
  saveAll(STORAGE_KEYS.attachments, filtered);
  return true;
}

// --- Message Templates ---

export function getTemplates(): MessageTemplate[] {
  return getAll<MessageTemplate>(STORAGE_KEYS.templates);
}

export function createTemplate(
  data: Omit<MessageTemplate, "id" | "user_id" | "created_at" | "updated_at">
): MessageTemplate {
  const template: MessageTemplate = {
    ...data,
    id: generateId(),
    user_id: "local",
    created_at: now(),
    updated_at: now(),
  };
  const all = getAll<MessageTemplate>(STORAGE_KEYS.templates);
  all.push(template);
  saveAll(STORAGE_KEYS.templates, all);
  return template;
}

export function updateTemplate(
  id: string,
  data: Partial<MessageTemplate>
): MessageTemplate | undefined {
  const all = getAll<MessageTemplate>(STORAGE_KEYS.templates);
  const idx = all.findIndex((t) => t.id === id);
  if (idx === -1) return undefined;
  all[idx] = { ...all[idx], ...data, updated_at: now() };
  saveAll(STORAGE_KEYS.templates, all);
  return all[idx];
}

export function deleteTemplate(id: string): boolean {
  const all = getAll<MessageTemplate>(STORAGE_KEYS.templates);
  const filtered = all.filter((t) => t.id !== id);
  if (filtered.length === all.length) return false;
  saveAll(STORAGE_KEYS.templates, filtered);
  return true;
}

// --- Stage change helpers ---

export function changeProjectStage(
  projectId: string,
  newStage: PipelineStage,
  autoTasks?: { title: string; daysFromNow: number }[]
): Project | undefined {
  const project = getProject(projectId);
  if (!project) return undefined;

  const oldStage = project.stage;
  const updated = updateProject(projectId, {
    stage: newStage,
    ...(newStage === "signe" ? { signature_date: now() } : {}),
  });

  // Auto activity
  createActivity({
    project_id: projectId,
    type: "stage_change",
    content: `Étape : ${oldStage} → ${newStage}`,
    is_auto: true,
  });

  // Auto tasks
  if (autoTasks) {
    for (const at of autoTasks) {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + at.daysFromNow);
      createTask({
        project_id: projectId,
        title: at.title,
        due_date: dueDate.toISOString(),
        status: "todo",
        is_auto_generated: true,
        source_type: "stage_change",
      });
    }
  }

  return updated;
}

// Create devis relance tasks when moving to "devis_envoye"
export function createDevisRelances(projectId: string): void {
  const relances = [
    { title: "Relance devis J+2", daysFromNow: 2 },
    { title: "Relance devis J+7", daysFromNow: 7 },
    { title: "Relance devis J+14", daysFromNow: 14 },
  ];
  for (const r of relances) {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + r.daysFromNow);
    createTask({
      project_id: projectId,
      title: r.title,
      due_date: dueDate.toISOString(),
      status: "todo",
      is_auto_generated: true,
      source_type: "devis_relance",
    });
  }
}

// Cancel pending devis relances (when project is signed or lost)
export function cancelDevisRelances(projectId: string): void {
  const all = getAll<Task>(STORAGE_KEYS.tasks);
  const updated = all.map((t) => {
    if (
      t.project_id === projectId &&
      t.source_type === "devis_relance" &&
      t.status !== "done"
    ) {
      return { ...t, status: "done" as TaskStatus, completed_at: now() };
    }
    return t;
  });
  saveAll(STORAGE_KEYS.tasks, updated);
}
