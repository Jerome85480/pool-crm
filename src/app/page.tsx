"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getProjects,
  getTodayTasks,
  completeTask,
} from "@/lib/store";
import { Project, Task, STAGE_LABELS, STAGE_COLORS, PRIORITY_COLORS, PROJECT_TYPE_LABELS, PIPELINE_ORDER } from "@/types";
import { formatDateShort, formatCurrency, clientFullName, isOverdue } from "@/lib/utils";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [todayTasks, setTodayTasks] = useState<Task[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    refresh();
  }, []);

  function refresh() {
    setProjects(getProjects());
    setTodayTasks(getTodayTasks());
  }

  function handleCompleteTask(taskId: string) {
    completeTask(taskId);
    refresh();
  }

  if (!mounted) return <DashboardSkeleton />;

  // Pipeline counts
  const stageCounts: Record<string, number> = {};
  let pipelineTotal = 0;
  for (const p of projects) {
    if (p.stage !== "termine" && p.stage !== "perdu") {
      stageCounts[p.stage] = (stageCounts[p.stage] || 0) + 1;
      pipelineTotal += p.budget || 0;
    }
  }

  // Alerts: projects without next action or overdue
  const alerts = projects.filter(
    (p) =>
      p.stage !== "termine" &&
      p.stage !== "perdu" &&
      (!p.next_action_date || isOverdue(p.next_action_date))
  );

  return (
    <div>
      {/* Pool-themed hero header */}
      <div className="pool-header px-4 pt-6 pb-12 relative">
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                <PoolIcon className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">PoolCRM</h1>
                <p className="text-xs text-brand-200">
                  {new Date().toLocaleDateString("fr-FR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </p>
              </div>
            </div>
            <Link
              href="/settings"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
            >
              <BellIcon className="text-white" />
            </Link>
          </div>

          {/* Mini pipeline summary in header */}
          <div className="grid grid-cols-4 gap-2">
            {PIPELINE_ORDER.filter((s) => s !== "termine" && s !== "perdu" && s !== "sav").slice(0, 4).map((stage) => (
              <div key={stage} className="rounded-xl bg-white/10 backdrop-blur-sm px-2 py-2 text-center">
                <div className="text-xl font-bold text-white">{stageCounts[stage] || 0}</div>
                <div className="text-[10px] text-brand-200 truncate">{STAGE_LABELS[stage]}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <p className="text-sm text-brand-100">
              CA pipeline : <span className="font-bold text-white">{formatCurrency(pipelineTotal)}</span>
            </p>
            <Link href="/pipeline" className="text-xs font-medium text-brand-200 hover:text-white transition-colors">
              Voir pipeline &rarr;
            </Link>
          </div>
        </div>

        {/* Wave decoration */}
        <div className="pool-wave">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-8">
            <path
              d="M0,60 C200,100 400,20 600,60 C800,100 1000,20 1200,60 L1200,120 L0,120 Z"
              className="fill-gray-50"
            />
          </svg>
        </div>
      </div>

      <div className="space-y-4 px-4 -mt-2">
        {/* Today Tasks */}
        <section className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-pool-100 text-pool-600 text-xs">&#10003;</span>
              À faire aujourd&apos;hui
            </h2>
            <span className="badge bg-brand-50 text-brand-700">{todayTasks.length}</span>
          </div>
          {todayTasks.length === 0 ? (
            <p className="text-sm text-gray-400 py-2">Aucune tâche pour aujourd&apos;hui</p>
          ) : (
            <ul className="space-y-2">
              {todayTasks.slice(0, 5).map((task) => (
                <li key={task.id} className="flex items-start gap-3">
                  <button
                    onClick={() => handleCompleteTask(task.id)}
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                      isOverdue(task.due_date)
                        ? "border-red-400 hover:bg-red-50"
                        : "border-brand-300 hover:bg-pool-50 hover:border-pool-400"
                    )}
                  >
                    <span className="sr-only">Terminer</span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/projects/${task.project_id}`}
                      className="text-sm font-medium text-gray-900 hover:text-brand-600 truncate block"
                    >
                      {task.title}
                    </Link>
                    {task.project && (
                      <p className="text-xs text-gray-400 truncate">
                        {task.project.client
                          ? clientFullName(task.project.client)
                          : ""}{" "}
                        — {PROJECT_TYPE_LABELS[task.project.type]}
                      </p>
                    )}
                  </div>
                  {isOverdue(task.due_date) && (
                    <span className="badge bg-red-100 text-red-700 shrink-0">En retard</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {todayTasks.length > 5 && (
            <Link
              href="/agenda"
              className="mt-3 block text-center text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Voir tout ({todayTasks.length})
            </Link>
          )}
        </section>

        {/* Alerts */}
        {alerts.length > 0 && (
          <section className="card p-4 border-l-4 border-sand-400">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sand-100 text-sand-500 text-xs">&#9888;</span>
                Alertes
              </h2>
              <span className="badge bg-sand-100 text-sand-500">{alerts.length}</span>
            </div>
            <ul className="space-y-2">
              {alerts.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/projects/${p.id}`}
                    className="flex items-center gap-3 rounded-xl p-2.5 -mx-2 hover:bg-gray-50 transition-colors"
                  >
                    <span
                      className={cn(
                        "badge shrink-0",
                        !p.next_action_date
                          ? "bg-red-100 text-red-700"
                          : "bg-sand-100 text-sand-500"
                      )}
                    >
                      {!p.next_action_date ? "Sans action" : "En retard"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {p.client ? clientFullName(p.client) : "Client"}
                      </p>
                      <p className="text-xs text-gray-400 truncate">
                        {STAGE_LABELS[p.stage]} — {PROJECT_TYPE_LABELS[p.type]}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Recent projects */}
        <section className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-50 text-brand-600 text-xs">&#9679;</span>
              Projets récents
            </h2>
            <Link href="/clients" className="text-sm font-medium text-brand-600 hover:text-brand-700">
              Tous &rarr;
            </Link>
          </div>
          {projects.length === 0 ? (
            <div className="py-10 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 mb-3">
                <PoolIcon className="h-8 w-8 text-brand-400" />
              </div>
              <p className="text-sm text-gray-400 mb-4">Aucun projet pour le moment</p>
              <Link href="/clients?new=1" className="btn-primary">
                + Ajouter un client
              </Link>
            </div>
          ) : (
            <ul className="space-y-2">
              {projects.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/projects/${p.id}`}
                    className="flex items-center gap-3 rounded-xl p-2.5 -mx-2 hover:bg-gray-50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {p.client ? clientFullName(p.client) : "Client"}
                      </p>
                      <p className="text-xs text-gray-400">
                        {PROJECT_TYPE_LABELS[p.type]}
                        {p.budget ? ` — ${formatCurrency(p.budget)}` : ""}
                      </p>
                    </div>
                    <span className={cn("badge shrink-0", STAGE_COLORS[p.stage])}>
                      {STAGE_LABELS[p.stage]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* FAB — Quick add */}
      <Link href="/clients?new=1" className="fab" aria-label="Ajout rapide">
        <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
      </Link>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div>
      <div className="pool-header px-4 pt-6 pb-12 relative">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-xl bg-white/20 animate-pulse" />
            <div>
              <div className="h-6 w-28 bg-white/20 rounded animate-pulse" />
              <div className="h-3 w-36 bg-white/10 rounded animate-pulse mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-xl bg-white/10 px-2 py-3 animate-pulse">
                <div className="h-6 w-8 mx-auto bg-white/20 rounded mb-1" />
                <div className="h-2 w-12 mx-auto bg-white/10 rounded" />
              </div>
            ))}
          </div>
        </div>
        <div className="pool-wave">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-8">
            <path d="M0,60 C200,100 400,20 600,60 C800,100 1000,20 1200,60 L1200,120 L0,120 Z" className="fill-gray-50" />
          </svg>
        </div>
      </div>
      <div className="space-y-4 px-4 -mt-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card p-4">
            <div className="h-5 w-32 bg-gray-200 rounded-lg animate-pulse mb-3" />
            <div className="space-y-2">
              <div className="h-4 w-full bg-gray-100 rounded-lg animate-pulse" />
              <div className="h-4 w-3/4 bg-gray-100 rounded-lg animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PoolIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 17.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
    </svg>
  );
}

function BellIcon({ className }: { className?: string }) {
  return (
    <svg className={cn("h-6 w-6", className)} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
    </svg>
  );
}
