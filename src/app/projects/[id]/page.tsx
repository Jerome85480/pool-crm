"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  getProject,
  updateProject,
  getActivities,
  createActivity,
  getTasksByProject,
  createTask,
  completeTask,
  snoozeTask,
  getAttachments,
  createAttachment,
  deleteAttachment,
  changeProjectStage,
  createDevisRelances,
  cancelDevisRelances,
} from "@/lib/store";
import {
  Project,
  Client,
  Activity,
  Task,
  Attachment,
  ActivityType,
  PipelineStage,
  AttachmentCategory,
  STAGE_LABELS,
  STAGE_COLORS,
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  PROJECT_TYPE_LABELS,
  ATTACHMENT_CATEGORY_LABELS,
  PIPELINE_ORDER,
  stageIndex,
} from "@/types";
import {
  cn,
  clientFullName,
  formatCurrency,
  formatDateTime,
  formatDateShort,
  isOverdue,
  isToday,
  fileIcon,
  fileSizeLabel,
} from "@/lib/utils";

type Tab = "infos" | "timeline" | "pj" | "taches";

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [project, setProject] = useState<(Project & { client?: Client }) | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [tab, setTab] = useState<Tab>("infos");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    refresh();
  }, []);

  function refresh() {
    const id = params.id as string;
    const p = getProject(id);
    if (p) {
      setProject(p);
      setActivities(getActivities(id));
      setTasks(getTasksByProject(id));
      setAttachments(getAttachments(id));
    }
  }

  if (!mounted || !project) return null;

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <div className="page-header">
        <button onClick={() => router.back()} className="btn-ghost">&larr;</button>
        <h1 className="page-title flex-1 text-center truncate">
          {project.client ? clientFullName(project.client) : "Projet"}
        </h1>
        <div className="w-10" />
      </div>

      {/* Project header info */}
      <div className="bg-gradient-to-br from-brand-50 to-pool-50 border-b border-brand-100 px-4 py-3">
        <div className="flex items-center gap-2 mb-2">
          <span className={cn("badge", STAGE_COLORS[project.stage])}>
            {STAGE_LABELS[project.stage]}
          </span>
          <span className={cn("badge", PRIORITY_COLORS[project.priority])}>
            {PRIORITY_LABELS[project.priority]}
          </span>
          <span className="text-xs text-gray-500 ml-auto">
            {PROJECT_TYPE_LABELS[project.type]}
            {project.budget ? ` — ${formatCurrency(project.budget)}` : ""}
          </span>
        </div>
        {/* Next action block */}
        {project.next_action_label && (
          <div
            className={cn(
              "rounded-xl p-3 mt-2",
              project.next_action_date && isOverdue(project.next_action_date)
                ? "bg-red-50 border border-red-200"
                : "bg-white/80 border border-brand-200"
            )}
          >
            <p className="text-xs font-medium text-gray-400 mb-0.5">PROCHAINE ACTION</p>
            <p className="text-sm font-semibold text-gray-900">{project.next_action_label}</p>
            {project.next_action_date && (
              <p className="text-xs text-gray-600 mt-0.5">
                {formatDateShort(project.next_action_date)}
                {isOverdue(project.next_action_date) && (
                  <span className="text-red-600 font-medium ml-1">— En retard</span>
                )}
              </p>
            )}
          </div>
        )}
        {/* Quick client contact */}
        {project.client && (
          <div className="flex gap-2 mt-3">
            <a href={`tel:${project.client.phone}`} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-white/80 border border-brand-100 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-white transition-colors">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" /></svg>
              Appeler
            </a>
            {project.client.email && (
              <a href={`mailto:${project.client.email}`} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-white/80 border border-brand-100 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-white transition-colors">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" /></svg>
                Email
              </a>
            )}
            {project.client.address && (
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(
                  `${project.client.address} ${project.client.city}`
                )}`}
                target="_blank"
                rel="noopener"
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-white/80 border border-brand-100 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-white transition-colors"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" /></svg>
                Plan
              </a>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-100">
        <div className="flex">
          {(
            [
              { key: "infos", label: "Infos" },
              { key: "timeline", label: "Timeline" },
              { key: "pj", label: `PJ (${attachments.length})` },
              { key: "taches", label: `Tâches (${tasks.filter((t) => t.status !== "done").length})` },
            ] as { key: Tab; label: string }[]
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "flex-1 py-3 text-sm font-medium text-center border-b-2 transition-colors",
                tab === t.key
                  ? "border-brand-500 text-brand-600"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-4 pb-24">
        {tab === "infos" && <InfosTab project={project} onUpdate={refresh} />}
        {tab === "timeline" && <TimelineTab activities={activities} projectId={project.id} onUpdate={refresh} />}
        {tab === "pj" && <AttachmentsTab attachments={attachments} project={project} onUpdate={refresh} />}
        {tab === "taches" && <TasksTab tasks={tasks} projectId={project.id} onUpdate={refresh} />}
      </div>
    </div>
  );
}

// ==================== Infos Tab ====================
function InfosTab({ project, onUpdate }: { project: Project & { client?: Client }; onUpdate: () => void }) {
  return (
    <div className="space-y-4">
      <div className="card p-4 space-y-3">
        <h3 className="section-title">Projet</h3>
        <InfoRow label="Type" value={PROJECT_TYPE_LABELS[project.type]} />
        <InfoRow label="Budget" value={project.budget ? formatCurrency(project.budget) : "Non défini"} />
        <InfoRow label="Priorité" value={PRIORITY_LABELS[project.priority]} />
        {project.desired_date && <InfoRow label="Date souhaitée" value={formatDateShort(project.desired_date)} />}
        {project.signature_date && <InfoRow label="Date signature" value={formatDateShort(project.signature_date)} />}
        {project.start_date && <InfoRow label="Début chantier" value={formatDateShort(project.start_date)} />}
        {project.end_date && <InfoRow label="Fin chantier" value={formatDateShort(project.end_date)} />}
      </div>

      <div className="card p-4">
        <h3 className="section-title mb-2">Résumé du besoin</h3>
        <p className="text-sm text-gray-900 whitespace-pre-wrap">{project.summary || "—"}</p>
      </div>

      {project.sensitive_points && (
        <div className="card p-4 border-l-4 border-sand-400">
          <h3 className="section-title mb-2">Points sensibles</h3>
          <p className="text-sm text-gray-900 whitespace-pre-wrap">{project.sensitive_points}</p>
        </div>
      )}

      {project.client && (
        <div className="card p-4">
          <h3 className="section-title mb-2">Client</h3>
          <Link href={`/clients/${project.client.id}`} className="text-sm text-brand-600 font-medium hover:underline">
            {clientFullName(project.client)}
          </Link>
          <p className="text-xs text-gray-400 mt-1">{project.client.phone}</p>
          {project.client.address && (
            <p className="text-xs text-gray-400">{project.client.address}, {project.client.city}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ==================== Timeline Tab ====================
function TimelineTab({
  activities,
  projectId,
  onUpdate,
}: {
  activities: Activity[];
  projectId: string;
  onUpdate: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [actType, setActType] = useState<ActivityType>("note");
  const [content, setContent] = useState("");

  function handleAdd() {
    if (!content.trim()) return;
    createActivity({
      project_id: projectId,
      type: actType,
      content: content.trim(),
      is_auto: false,
    });
    setContent("");
    setShowForm(false);
    onUpdate();
  }

  const typeIcons: Record<ActivityType, string> = {
    call: "📞",
    meeting: "📅",
    email: "✉️",
    visit: "🏠",
    note: "📝",
    stage_change: "📊",
    attachment: "📎",
    task: "✅",
  };

  const typeLabels: Record<ActivityType, string> = {
    call: "Appel",
    meeting: "RDV",
    email: "Email",
    visit: "Visite",
    note: "Note",
    stage_change: "Étape",
    attachment: "PJ",
    task: "Tâche",
  };

  return (
    <div>
      <button onClick={() => setShowForm(!showForm)} className="btn-primary w-full mb-4">
        + Ajouter une activité
      </button>

      {showForm && (
        <div className="card p-4 mb-4 space-y-3">
          <div>
            <label className="label">Type</label>
            <select
              value={actType}
              onChange={(e) => setActType(e.target.value as ActivityType)}
              className="select-field"
            >
              {(["call", "meeting", "email", "visit", "note"] as ActivityType[]).map((t) => (
                <option key={t} value={t}>{typeLabels[t]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Commentaire</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="textarea-field"
              rows={3}
              placeholder="Détails de l'activité..."
            />
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowForm(false)} className="btn-secondary flex-1">Annuler</button>
            <button onClick={handleAdd} className="btn-primary flex-1">Ajouter</button>
          </div>
        </div>
      )}

      {activities.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-8">Aucune activité enregistrée</p>
      ) : (
        <ul className="space-y-3">
          {activities.map((act) => (
            <li key={act.id} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm",
                  act.is_auto ? "bg-gray-100" : "bg-brand-50"
                )}>
                  {typeIcons[act.type]}
                </div>
                <div className="w-px flex-1 bg-gray-100 mt-1" />
              </div>
              <div className="flex-1 pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-500">{typeLabels[act.type]}</span>
                  <span className="text-xs text-gray-300">{formatDateTime(act.created_at)}</span>
                  {act.is_auto && <span className="badge bg-gray-100 text-gray-400 text-xs">auto</span>}
                </div>
                <p className="text-sm text-gray-900 mt-0.5 whitespace-pre-wrap">{act.content}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ==================== Attachments Tab ====================
function AttachmentsTab({
  attachments,
  project,
  onUpdate,
}: {
  attachments: Attachment[];
  project: Project;
  onUpdate: () => void;
}) {
  const [showUpload, setShowUpload] = useState(false);
  const [category, setCategory] = useState<AttachmentCategory>("devis");
  const [comment, setComment] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showStagePrompt, setShowStagePrompt] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleUpload() {
    if (!selectedFile) return;

    const reader = new FileReader();
    reader.onload = () => {
      const attachment = createAttachment({
        project_id: project.id,
        file_name: selectedFile.name,
        file_path: reader.result as string,
        file_size: selectedFile.size,
        mime_type: selectedFile.type,
        category,
        comment: comment.trim() || undefined,
      });

      createActivity({
        project_id: project.id,
        type: "attachment",
        content: `Pièce jointe ajoutée : ${selectedFile.name} (${ATTACHMENT_CATEGORY_LABELS[category]})`,
        is_auto: true,
      });

      if (category === "devis" && stageIndex(project.stage) < stageIndex("devis_envoye")) {
        setShowStagePrompt(true);
      }

      setSelectedFile(null);
      setComment("");
      setShowUpload(false);
      onUpdate();
    };
    reader.readAsDataURL(selectedFile);
  }

  function handleStageChange(accept: boolean) {
    if (accept) {
      changeProjectStage(project.id, "devis_envoye");
      createDevisRelances(project.id);
    }
    setShowStagePrompt(false);
    onUpdate();
  }

  function handleDelete(id: string) {
    if (confirm("Supprimer cette pièce jointe ?")) {
      deleteAttachment(id);
      onUpdate();
    }
  }

  const grouped: Record<string, Attachment[]> = {};
  for (const att of attachments) {
    if (!grouped[att.category]) grouped[att.category] = [];
    grouped[att.category].push(att);
  }

  return (
    <div>
      <button onClick={() => setShowUpload(!showUpload)} className="btn-primary w-full mb-4">
        + Upload une pièce jointe
      </button>

      {showUpload && (
        <div className="card p-4 mb-4 space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.heic"
            className="hidden"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
          />
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-brand-200 p-6 cursor-pointer hover:border-brand-400 hover:bg-brand-50/50 transition-all"
          >
            {selectedFile ? (
              <>
                <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
                <p className="text-xs text-gray-400">{fileSizeLabel(selectedFile.size)}</p>
              </>
            ) : (
              <>
                <span className="text-2xl mb-1">📄</span>
                <p className="text-sm text-gray-500">Choisir un fichier</p>
                <p className="text-xs text-gray-400">PDF, JPG, PNG — max 20 Mo</p>
              </>
            )}
          </div>
          <div>
            <label className="label">Catégorie *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AttachmentCategory)}
              className="select-field"
            >
              {Object.entries(ATTACHMENT_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Commentaire</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="textarea-field"
              rows={2}
              placeholder="Description optionnelle..."
            />
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setShowUpload(false); setSelectedFile(null); }} className="btn-secondary flex-1">
              Annuler
            </button>
            <button onClick={handleUpload} className="btn-primary flex-1" disabled={!selectedFile}>
              Enregistrer
            </button>
          </div>
        </div>
      )}

      {/* Stage change prompt */}
      {showStagePrompt && (
        <div className="card p-4 mb-4 border-l-4 border-sand-400 bg-sand-50">
          <p className="text-sm font-semibold text-gray-900 mb-2">
            Passer le projet à &laquo; Devis envoyé &raquo; ?
          </p>
          <p className="text-xs text-gray-500 mb-3">
            Les relances automatiques J+2, J+7, J+14 seront créées.
          </p>
          <div className="flex gap-2">
            <button onClick={() => handleStageChange(false)} className="btn-secondary flex-1 text-sm">
              Non, garder l&apos;étape
            </button>
            <button onClick={() => handleStageChange(true)} className="btn-primary flex-1 text-sm">
              Oui, changer
            </button>
          </div>
        </div>
      )}

      {/* Attachment list grouped by category */}
      {attachments.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-8">Aucune pièce jointe</p>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([cat, atts]) => (
            <div key={cat}>
              <h3 className="section-title mb-2">{ATTACHMENT_CATEGORY_LABELS[cat as AttachmentCategory]}</h3>
              <ul className="space-y-2">
                {atts.map((att) => (
                  <li key={att.id} className="card p-3 flex items-center gap-3">
                    <span className="text-xl">{fileIcon(att.mime_type)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{att.file_name}</p>
                      <p className="text-xs text-gray-400">
                        {fileSizeLabel(att.file_size)} — {formatDateShort(att.created_at)}
                      </p>
                      {att.comment && <p className="text-xs text-gray-500 mt-0.5">{att.comment}</p>}
                    </div>
                    <div className="flex gap-1">
                      {att.mime_type.startsWith("image/") && (
                        <a href={att.file_path} target="_blank" rel="noopener" className="btn-ghost text-xs">
                          Voir
                        </a>
                      )}
                      <a href={att.file_path} download={att.file_name} className="btn-ghost text-xs">
                        DL
                      </a>
                      <button onClick={() => handleDelete(att.id)} className="btn-ghost text-xs text-red-600">
                        &#10005;
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ==================== Tasks Tab ====================
function TasksTab({
  tasks,
  projectId,
  onUpdate,
}: {
  tasks: Task[];
  projectId: string;
  onUpdate: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(new Date().toISOString().split("T")[0]);
  const [showSnooze, setShowSnooze] = useState<string | null>(null);

  function handleAdd() {
    if (!title.trim()) return;
    createTask({
      project_id: projectId,
      title: title.trim(),
      due_date: new Date(dueDate).toISOString(),
      status: "todo",
      is_auto_generated: false,
      source_type: "manual",
    });
    createActivity({
      project_id: projectId,
      type: "task",
      content: `Tâche créée : ${title.trim()}`,
      is_auto: true,
    });
    setTitle("");
    setShowForm(false);
    onUpdate();
  }

  function handleComplete(taskId: string) {
    completeTask(taskId);
    onUpdate();
  }

  function handleSnooze(taskId: string, minutes: number) {
    const until = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    snoozeTask(taskId, until);
    setShowSnooze(null);
    onUpdate();
  }

  function handleSnoozeTomorrow(taskId: string) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(8, 0, 0, 0);
    snoozeTask(taskId, tomorrow.toISOString());
    setShowSnooze(null);
    onUpdate();
  }

  const pendingTasks = tasks.filter((t) => t.status !== "done");
  const doneTasks = tasks.filter((t) => t.status === "done");

  return (
    <div>
      <button onClick={() => setShowForm(!showForm)} className="btn-primary w-full mb-4">
        + Nouvelle tâche
      </button>

      {showForm && (
        <div className="card p-4 mb-4 space-y-3">
          <div>
            <label className="label">Titre</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
              placeholder="Relancer le client, vérifier disponibilité..."
            />
          </div>
          <div>
            <label className="label">Échéance</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowForm(false)} className="btn-secondary flex-1">Annuler</button>
            <button onClick={handleAdd} className="btn-primary flex-1">Ajouter</button>
          </div>
        </div>
      )}

      {/* Pending tasks */}
      {pendingTasks.length === 0 && doneTasks.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-8">Aucune tâche</p>
      ) : (
        <div className="space-y-4">
          {pendingTasks.length > 0 && (
            <div>
              <h3 className="section-title mb-2">À faire ({pendingTasks.length})</h3>
              <ul className="space-y-2">
                {pendingTasks.map((task) => (
                  <li key={task.id} className="card p-3">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => handleComplete(task.id)}
                        className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                          isOverdue(task.due_date)
                            ? "border-red-400 hover:bg-red-50"
                            : "border-brand-300 hover:bg-pool-50 hover:border-pool-400"
                        )}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">{task.title}</p>
                        <p className={cn(
                          "text-xs mt-0.5",
                          isOverdue(task.due_date) ? "text-red-600 font-medium" : "text-gray-400"
                        )}>
                          {formatDateShort(task.due_date)}
                          {isOverdue(task.due_date) && " — En retard"}
                          {task.is_auto_generated && " (auto)"}
                        </p>
                      </div>
                      <button
                        onClick={() => setShowSnooze(showSnooze === task.id ? null : task.id)}
                        className="btn-ghost text-xs shrink-0"
                      >
                        Snooze
                      </button>
                    </div>
                    {showSnooze === task.id && (
                      <div className="flex gap-1.5 mt-2 pl-8">
                        <button onClick={() => handleSnooze(task.id, 15)} className="badge bg-brand-50 text-brand-700 cursor-pointer hover:bg-brand-100">15min</button>
                        <button onClick={() => handleSnooze(task.id, 60)} className="badge bg-brand-50 text-brand-700 cursor-pointer hover:bg-brand-100">1h</button>
                        <button onClick={() => handleSnoozeTomorrow(task.id)} className="badge bg-brand-50 text-brand-700 cursor-pointer hover:bg-brand-100">Demain</button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {doneTasks.length > 0 && (
            <div>
              <h3 className="section-title mb-2">Terminées ({doneTasks.length})</h3>
              <ul className="space-y-1">
                {doneTasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-3 px-3 py-2 opacity-60">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pool-100 text-pool-600 text-xs">
                      &#10003;
                    </div>
                    <p className="text-sm text-gray-500 line-through truncate">{task.title}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-sm text-gray-400 shrink-0">{label}</span>
      <span className="text-sm text-gray-900 text-right">{value}</span>
    </div>
  );
}
