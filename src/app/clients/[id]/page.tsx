"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  getClient,
  updateClient,
  getProjectsByClient,
  createProject,
  deleteClientCascade,
} from "@/lib/store";
import {
  Client,
  Project,
  ProjectType,
  Priority,
  PipelineStage,
  LeadSource,
  LEAD_SOURCE_LABELS,
  PROJECT_TYPE_LABELS,
  PRIORITY_LABELS,
  STAGE_LABELS,
  STAGE_COLORS,
} from "@/types";
import { clientFullName, formatCurrency, formatDateShort, cn } from "@/lib/utils";

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [editing, setEditing] = useState(false);
  const [showNewProject, setShowNewProject] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    refresh();
  }, []);

  function refresh() {
    const id = params.id as string;
    const c = getClient(id);
    if (c) {
      setClient(c);
      setProjects(getProjectsByClient(id));
    }
  }

  if (!mounted || !client) return null;

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <button onClick={() => router.back()} className="btn-ghost">
          &larr;
        </button>
        <h1 className="page-title flex-1 text-center truncate">{clientFullName(client)}</h1>
        <button
          onClick={() => {
            if (confirm(`Supprimer ${clientFullName(client)} et tous ses projets ? Cette action est irréversible.`)) {
              deleteClientCascade(client.id);
              router.push("/clients");
            }
          }}
          className="btn-ghost text-red-500 text-sm"
        >
          Suppr.
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Quick actions */}
        <div className="flex gap-2">
          <a href={`tel:${client.phone}`} className="btn-secondary flex-1 text-center justify-center">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" /></svg>
            Appeler
          </a>
          {client.email && (
            <a href={`mailto:${client.email}`} className="btn-secondary flex-1 text-center justify-center">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" /></svg>
              Email
            </a>
          )}
          {client.address && (
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(
                `${client.address} ${client.city} ${client.postal_code}`
              )}`}
              target="_blank"
              rel="noopener"
              className="btn-secondary flex-1 text-center justify-center"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" /></svg>
              Plan
            </a>
          )}
        </div>

        {/* Client info */}
        <div className="card p-4 space-y-3">
          <InfoRow label="Téléphone" value={client.phone} href={`tel:${client.phone}`} />
          {client.phone2 && <InfoRow label="Tél. 2" value={client.phone2} />}
          {client.email && <InfoRow label="Email" value={client.email} href={`mailto:${client.email}`} />}
          {client.address && <InfoRow label="Adresse" value={`${client.address}, ${client.postal_code} ${client.city}`} />}
          <InfoRow label="Source" value={LEAD_SOURCE_LABELS[client.lead_source]} />
          {client.tags.length > 0 && (
            <div>
              <p className="text-xs text-gray-400 mb-1">Tags</p>
              <div className="flex flex-wrap gap-1">
                {client.tags.map((tag) => (
                  <span key={tag} className="badge bg-brand-50 text-brand-700">{tag}</span>
                ))}
              </div>
            </div>
          )}
          {client.notes && <InfoRow label="Notes" value={client.notes} />}
        </div>

        {/* Projects */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">
              Projets ({projects.length})
            </h2>
            <button onClick={() => setShowNewProject(true)} className="btn-primary text-sm">
              + Projet
            </button>
          </div>
          {projects.length === 0 ? (
            <p className="text-sm text-gray-400">Aucun projet pour ce client</p>
          ) : (
            <ul className="space-y-2">
              {projects.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/projects/${p.id}`}
                    className="flex items-center justify-between rounded-xl p-3 -mx-1 hover:bg-gray-50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {PROJECT_TYPE_LABELS[p.type]}
                      </p>
                      <p className="text-xs text-gray-400">
                        {p.budget ? formatCurrency(p.budget) : "Budget non défini"}
                      </p>
                    </div>
                    <span className={cn("badge", STAGE_COLORS[p.stage])}>
                      {STAGE_LABELS[p.stage]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* New project modal */}
      {showNewProject && (
        <NewProjectModal
          clientId={client.id}
          onClose={() => setShowNewProject(false)}
          onCreated={(projectId) => {
            refresh();
            setShowNewProject(false);
            router.push(`/projects/${projectId}`);
          }}
        />
      )}
    </div>
  );
}

function InfoRow({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href?: string;
}) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      {href ? (
        <a href={href} className="text-sm text-brand-600 hover:underline">
          {value}
        </a>
      ) : (
        <p className="text-sm text-gray-900">{value}</p>
      )}
    </div>
  );
}

function NewProjectModal({
  clientId,
  onClose,
  onCreated,
}: {
  clientId: string;
  onClose: () => void;
  onCreated: (projectId: string) => void;
}) {
  const [form, setForm] = useState({
    type: "piscine_neuve" as ProjectType,
    budget: "",
    priority: "moyenne" as Priority,
    summary: "",
    sensitive_points: "",
    next_action_label: "Premier contact",
    next_action_date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.summary.trim() || !form.next_action_label.trim()) return;
    const project = createProject({
      client_id: clientId,
      type: form.type,
      budget: form.budget ? parseInt(form.budget) : undefined,
      priority: form.priority,
      stage: "nouveau_lead" as PipelineStage,
      next_action_label: form.next_action_label.trim(),
      next_action_date: new Date(form.next_action_date).toISOString(),
      summary: form.summary.trim(),
      sensitive_points: form.sensitive_points.trim() || undefined,
    });
    onCreated(project.id);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Nouveau projet</h2>
          <button onClick={onClose} className="btn-ghost">&#10005;</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="label">Type de projet *</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as ProjectType })}
              className="select-field"
            >
              {Object.entries(PROJECT_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Budget estimé (&euro;)</label>
              <input
                type="number"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                className="input-field"
                placeholder="45000"
              />
            </div>
            <div>
              <label className="label">Priorité</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
                className="select-field"
              >
                {Object.entries(PRIORITY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Résumé du besoin *</label>
            <textarea
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="textarea-field"
              rows={3}
              required
              placeholder="Rénovation liner 8x4, margelles pierre, volet roulant..."
            />
          </div>
          <div>
            <label className="label">Points sensibles</label>
            <textarea
              value={form.sensitive_points}
              onChange={(e) => setForm({ ...form, sensitive_points: e.target.value })}
              className="textarea-field"
              rows={2}
              placeholder="Accès chantier, délais, technique..."
            />
          </div>
          <div className="border-t border-gray-100 pt-3 mt-3">
            <p className="section-title mb-2">Prochaine action (obligatoire)</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Action</label>
                <input
                  type="text"
                  value={form.next_action_label}
                  onChange={(e) => setForm({ ...form, next_action_label: e.target.value })}
                  className="input-field"
                  required
                  placeholder="Appeler pour qualifier"
                />
              </div>
              <div>
                <label className="label">Date</label>
                <input
                  type="date"
                  value={form.next_action_date}
                  onChange={(e) => setForm({ ...form, next_action_date: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Annuler
            </button>
            <button type="submit" className="btn-primary flex-1">
              Créer le projet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
