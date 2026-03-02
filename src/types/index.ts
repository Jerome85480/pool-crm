// ============================================================
// Pool CRM — Core Types
// ============================================================

// --- Enums ---

export type ProjectType = "piscine_neuve" | "renovation" | "spa" | "autre";

export type Priority = "haute" | "moyenne" | "basse";

export type PipelineStage =
  | "nouveau_lead"
  | "qualifie"
  | "rdv_planifie"
  | "visite_faite"
  | "devis_envoye"
  | "negociation"
  | "signe"
  | "chantier"
  | "termine"
  | "sav"
  | "perdu";

export type TaskStatus = "todo" | "in_progress" | "done";

export type TaskSourceType = "manual" | "devis_relance" | "stage_change";

export type ActivityType =
  | "call"
  | "meeting"
  | "email"
  | "visit"
  | "note"
  | "stage_change"
  | "attachment"
  | "task";

export type AttachmentCategory =
  | "devis"
  | "photos"
  | "plans"
  | "facture"
  | "sav"
  | "autre";

export type NotificationChannel = "push" | "email";

export type NotificationStatus = "pending" | "sent" | "snoozed" | "cancelled";

export type LeadSource =
  | "bouche_a_oreille"
  | "site_web"
  | "salon"
  | "pub"
  | "parrainage"
  | "autre";

// --- Entities ---

export interface Client {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  city?: string;
  postal_code?: string;
  tags: string[];
  lead_source: LeadSource;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  client_id: string;
  user_id: string;
  type: ProjectType;
  budget?: number;
  priority: Priority;
  stage: PipelineStage;
  next_action_label: string;
  next_action_date: string;
  summary: string;
  sensitive_points?: string;
  desired_date?: string;
  signature_date?: string;
  start_date?: string;
  end_date?: string;
  lost_reason?: string;
  created_at: string;
  updated_at: string;
  // Joined fields
  client?: Client;
}

export interface Activity {
  id: string;
  project_id: string;
  user_id: string;
  type: ActivityType;
  content: string;
  is_auto: boolean;
  created_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  user_id: string;
  title: string;
  description?: string;
  due_date: string;
  status: TaskStatus;
  snooze_until?: string;
  snooze_count: number;
  is_auto_generated: boolean;
  source_type: TaskSourceType;
  created_at: string;
  completed_at?: string;
  // Joined
  project?: Project;
}

export interface Attachment {
  id: string;
  project_id: string;
  user_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  category: AttachmentCategory;
  comment?: string;
  created_at: string;
}

export interface ScheduledNotification {
  id: string;
  user_id: string;
  task_id?: string;
  project_id?: string;
  type: string;
  title: string;
  body: string;
  scheduled_at: string;
  sent_at?: string;
  channel: NotificationChannel;
  status: NotificationStatus;
  snooze_until?: string;
  created_at: string;
}

export interface PipelineStageConfig {
  id: string;
  user_id: string;
  name: string;
  slug: PipelineStage;
  position: number;
  color: string;
  auto_task_template?: string;
  is_active: boolean;
}

export interface MessageTemplate {
  id: string;
  user_id: string;
  category: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

// --- UI Helpers ---

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  piscine_neuve: "Piscine neuve",
  renovation: "Rénovation",
  spa: "Spa",
  autre: "Autre",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  haute: "Haute",
  moyenne: "Moyenne",
  basse: "Basse",
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  haute: "text-red-600 bg-red-50",
  moyenne: "text-yellow-600 bg-yellow-50",
  basse: "text-green-600 bg-green-50",
};

export const STAGE_LABELS: Record<PipelineStage, string> = {
  nouveau_lead: "Nouveau lead",
  qualifie: "Qualifié",
  rdv_planifie: "RDV planifié",
  visite_faite: "Visite faite",
  devis_envoye: "Devis envoyé",
  negociation: "Négociation",
  signe: "Signé",
  chantier: "Chantier",
  termine: "Terminé",
  sav: "SAV",
  perdu: "Perdu",
};

export const STAGE_COLORS: Record<PipelineStage, string> = {
  nouveau_lead: "bg-gray-100 text-gray-800",
  qualifie: "bg-blue-100 text-blue-800",
  rdv_planifie: "bg-indigo-100 text-indigo-800",
  visite_faite: "bg-purple-100 text-purple-800",
  devis_envoye: "bg-amber-100 text-amber-800",
  negociation: "bg-orange-100 text-orange-800",
  signe: "bg-green-100 text-green-800",
  chantier: "bg-cyan-100 text-cyan-800",
  termine: "bg-emerald-100 text-emerald-800",
  sav: "bg-teal-100 text-teal-800",
  perdu: "bg-red-100 text-red-800",
};

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  bouche_a_oreille: "Bouche-à-oreille",
  site_web: "Site web",
  salon: "Salon",
  pub: "Publicité",
  parrainage: "Parrainage",
  autre: "Autre",
};

export const ATTACHMENT_CATEGORY_LABELS: Record<AttachmentCategory, string> = {
  devis: "Devis",
  photos: "Photos chantier",
  plans: "Plans",
  facture: "Facture",
  sav: "SAV",
  autre: "Autre",
};

export const PIPELINE_ORDER: PipelineStage[] = [
  "nouveau_lead",
  "qualifie",
  "rdv_planifie",
  "visite_faite",
  "devis_envoye",
  "negociation",
  "signe",
  "chantier",
  "termine",
  "sav",
  "perdu",
];

// Stage index for comparison (e.g., "is stage before devis_envoye?")
export function stageIndex(stage: PipelineStage): number {
  return PIPELINE_ORDER.indexOf(stage);
}
