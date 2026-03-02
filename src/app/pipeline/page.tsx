"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getProjects,
  getProjectsByStage,
  changeProjectStage,
  createDevisRelances,
  cancelDevisRelances,
} from "@/lib/store";
import {
  Project,
  PipelineStage,
  PIPELINE_ORDER,
  STAGE_LABELS,
  STAGE_COLORS,
  PRIORITY_COLORS,
  PROJECT_TYPE_LABELS,
} from "@/types";
import { clientFullName, formatCurrency, formatDateShort, cn, isOverdue } from "@/lib/utils";

export default function PipelinePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
  const [moveModal, setMoveModal] = useState<Project | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setProjects(getProjects());
  }, []);

  function refresh() {
    setProjects(getProjects());
  }

  function handleMoveProject(project: Project, newStage: PipelineStage) {
    // Special logic for devis_envoye
    if (newStage === "devis_envoye") {
      changeProjectStage(project.id, newStage);
      createDevisRelances(project.id);
    } else if (newStage === "signe" || newStage === "perdu") {
      cancelDevisRelances(project.id);
      changeProjectStage(project.id, newStage);
    } else {
      changeProjectStage(project.id, newStage);
    }
    setMoveModal(null);
    refresh();
  }

  if (!mounted) return null;

  // Active pipeline stages (exclude perdu from main flow)
  const activeStages = PIPELINE_ORDER.filter((s) => s !== "perdu");
  const currentStage = activeStages[currentStageIdx];
  const stageProjects = projects.filter((p) => p.stage === currentStage);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipeline</h1>
        <div className="text-sm text-gray-400">
          {projects.filter((p) => p.stage !== "termine" && p.stage !== "perdu").length} projets actifs
        </div>
      </div>

      {/* Stage navigation — horizontal scroll */}
      <div className="border-b border-gray-100 bg-white">
        <div className="flex overflow-x-auto scroll-smooth px-2 py-2 gap-1.5 no-scrollbar">
          {activeStages.map((stage, idx) => {
            const count = projects.filter((p) => p.stage === stage).length;
            return (
              <button
                key={stage}
                onClick={() => setCurrentStageIdx(idx)}
                className={cn(
                  "shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap",
                  idx === currentStageIdx
                    ? "bg-gradient-to-r from-brand-500 to-pool-600 text-white shadow-sm"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                )}
              >
                {STAGE_LABELS[stage]} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Column content */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {currentStageIdx > 0 && (
              <button
                onClick={() => setCurrentStageIdx(currentStageIdx - 1)}
                className="btn-ghost text-sm"
              >
                &larr;
              </button>
            )}
            <h2 className="font-semibold text-gray-900">
              {STAGE_LABELS[currentStage]}
            </h2>
            {currentStageIdx < activeStages.length - 1 && (
              <button
                onClick={() => setCurrentStageIdx(currentStageIdx + 1)}
                className="btn-ghost text-sm"
              >
                &rarr;
              </button>
            )}
          </div>
          <span className="badge bg-brand-50 text-brand-700">
            {stageProjects.length}
          </span>
        </div>

        {stageProjects.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 mb-3">
              <svg className="h-6 w-6 text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 13.5h3.86a2.25 2.25 0 0 1 2.012 1.244l.256.512a2.25 2.25 0 0 0 2.013 1.244h3.218a2.25 2.25 0 0 0 2.013-1.244l.256-.512a2.25 2.25 0 0 1 2.013-1.244h3.859" />
              </svg>
            </div>
            <p className="text-sm text-gray-400">
              Aucun projet dans cette étape
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {stageProjects.map((project) => (
              <li key={project.id} className="card p-4">
                <Link href={`/projects/${project.id}`}>
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {project.client
                          ? clientFullName(project.client)
                          : "Client"}
                      </p>
                      <p className="text-xs text-gray-400">
                        {PROJECT_TYPE_LABELS[project.type]}
                        {project.budget
                          ? ` — ${formatCurrency(project.budget)}`
                          : ""}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "badge",
                        PRIORITY_COLORS[project.priority]
                      )}
                    >
                      {project.priority === "haute"
                        ? "Haute"
                        : project.priority === "moyenne"
                        ? "Moy."
                        : "Basse"}
                    </span>
                  </div>
                  {project.next_action_label && (
                    <div
                      className={cn(
                        "flex items-center gap-2 text-xs rounded-xl p-2.5",
                        project.next_action_date &&
                          isOverdue(project.next_action_date)
                          ? "bg-red-50 text-red-700"
                          : "bg-brand-50 text-brand-700"
                      )}
                    >
                      <span>&#9654;</span>
                      <span className="font-medium truncate">
                        {project.next_action_label}
                      </span>
                      {project.next_action_date && (
                        <span className="ml-auto shrink-0">
                          {formatDateShort(project.next_action_date)}
                        </span>
                      )}
                    </div>
                  )}
                </Link>
                <button
                  onClick={() => setMoveModal(project)}
                  className="mt-3 w-full btn-secondary text-xs"
                >
                  Déplacer vers...
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Move modal */}
      {moveModal && (
        <MoveProjectModal
          project={moveModal}
          onClose={() => setMoveModal(null)}
          onMove={handleMoveProject}
        />
      )}
    </div>
  );
}

function MoveProjectModal({
  project,
  onClose,
  onMove,
}: {
  project: Project;
  onClose: () => void;
  onMove: (project: Project, stage: PipelineStage) => void;
}) {
  const [lostReason, setLostReason] = useState("");

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold mb-1">Déplacer le projet</h2>
        <p className="text-sm text-gray-400 mb-4">
          {project.client ? clientFullName(project.client) : "Projet"} —{" "}
          {STAGE_LABELS[project.stage]}
        </p>
        <ul className="space-y-1">
          {PIPELINE_ORDER.filter((s) => s !== project.stage).map((stage) => (
            <li key={stage}>
              <button
                onClick={() => {
                  if (stage === "perdu" && !lostReason.trim()) {
                    return;
                  }
                  onMove(project, stage);
                }}
                className={cn(
                  "w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition-colors hover:bg-gray-50",
                  stage === "signe"
                    ? "text-green-700 font-semibold"
                    : stage === "perdu"
                    ? "text-red-600"
                    : "text-gray-700"
                )}
              >
                <span className={cn("w-3 h-3 rounded-full", STAGE_COLORS[stage].split(" ")[0])} />
                {STAGE_LABELS[stage]}
              </button>
            </li>
          ))}
        </ul>
        <button onClick={onClose} className="mt-4 w-full btn-secondary">
          Annuler
        </button>
      </div>
    </div>
  );
}
