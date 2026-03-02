"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getTasks, completeTask, snoozeTask } from "@/lib/store";
import { Task, PROJECT_TYPE_LABELS } from "@/types";
import { cn, formatDateShort, isOverdue, isToday, clientFullName } from "@/lib/utils";

export default function AgendaPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<"today" | "week" | "all">("today");
  const [showSnooze, setShowSnooze] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    refresh();
  }, []);

  function refresh() {
    setTasks(getTasks().filter((t) => t.status !== "done"));
  }

  function handleComplete(taskId: string) {
    completeTask(taskId);
    refresh();
  }

  function handleSnooze(taskId: string, minutes: number) {
    const until = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    snoozeTask(taskId, until);
    setShowSnooze(null);
    refresh();
  }

  function handleSnoozeTomorrow(taskId: string) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(8, 0, 0, 0);
    snoozeTask(taskId, tomorrow.toISOString());
    setShowSnooze(null);
    refresh();
  }

  if (!mounted) return null;

  const today = new Date().toISOString().split("T")[0];
  const endOfWeek = new Date();
  endOfWeek.setDate(endOfWeek.getDate() + 7);
  const weekEnd = endOfWeek.toISOString().split("T")[0];

  const filtered = tasks.filter((t) => {
    if (filter === "today") {
      return isToday(t.due_date) || isOverdue(t.due_date);
    }
    if (filter === "week") {
      return t.due_date.split("T")[0] <= weekEnd;
    }
    return true;
  });

  const overdueTasks = filtered.filter((t) => isOverdue(t.due_date) && !isToday(t.due_date));
  const todayTasks = filtered.filter((t) => isToday(t.due_date));
  const futureTasks = filtered.filter((t) => !isOverdue(t.due_date) && !isToday(t.due_date));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agenda</h1>
        <span className="text-sm text-gray-400">{filtered.length} tâche{filtered.length !== 1 ? "s" : ""}</span>
      </div>

      {/* Filter tabs */}
      <div className="bg-white border-b border-gray-100 px-4 py-2">
        <div className="flex gap-2">
          {([
            { key: "today", label: "Aujourd'hui" },
            { key: "week", label: "Cette semaine" },
            { key: "all", label: "Toutes" },
          ] as { key: typeof filter; label: string }[]).map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-xl px-4 py-1.5 text-sm font-medium transition-all",
                filter === f.key
                  ? "bg-gradient-to-r from-brand-500 to-pool-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pool-50 mb-3">
              <svg className="h-7 w-7 text-pool-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
            </div>
            <p className="text-sm text-gray-400">
              {filter === "today"
                ? "Rien à faire aujourd'hui !"
                : "Aucune tâche en cours"}
            </p>
          </div>
        ) : (
          <>
            {/* Overdue */}
            {overdueTasks.length > 0 && (
              <TaskSection
                title={`En retard (${overdueTasks.length})`}
                tasks={overdueTasks}
                onComplete={handleComplete}
                onSnooze={handleSnooze}
                onSnoozeTomorrow={handleSnoozeTomorrow}
                showSnooze={showSnooze}
                setShowSnooze={setShowSnooze}
                variant="overdue"
              />
            )}
            {/* Today */}
            {todayTasks.length > 0 && (
              <TaskSection
                title={`Aujourd'hui (${todayTasks.length})`}
                tasks={todayTasks}
                onComplete={handleComplete}
                onSnooze={handleSnooze}
                onSnoozeTomorrow={handleSnoozeTomorrow}
                showSnooze={showSnooze}
                setShowSnooze={setShowSnooze}
                variant="today"
              />
            )}
            {/* Future */}
            {futureTasks.length > 0 && (
              <TaskSection
                title={`À venir (${futureTasks.length})`}
                tasks={futureTasks}
                onComplete={handleComplete}
                onSnooze={handleSnooze}
                onSnoozeTomorrow={handleSnoozeTomorrow}
                showSnooze={showSnooze}
                setShowSnooze={setShowSnooze}
                variant="future"
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function TaskSection({
  title,
  tasks,
  onComplete,
  onSnooze,
  onSnoozeTomorrow,
  showSnooze,
  setShowSnooze,
  variant,
}: {
  title: string;
  tasks: Task[];
  onComplete: (id: string) => void;
  onSnooze: (id: string, minutes: number) => void;
  onSnoozeTomorrow: (id: string) => void;
  showSnooze: string | null;
  setShowSnooze: (id: string | null) => void;
  variant: "overdue" | "today" | "future";
}) {
  return (
    <div>
      <h2
        className={cn(
          "text-sm font-semibold mb-2",
          variant === "overdue"
            ? "text-red-600"
            : variant === "today"
            ? "text-brand-600"
            : "text-gray-400"
        )}
      >
        {title}
      </h2>
      <ul className="space-y-2">
        {tasks.map((task) => (
          <li key={task.id} className="card p-3">
            <div className="flex items-start gap-3">
              <button
                onClick={() => onComplete(task.id)}
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                  variant === "overdue"
                    ? "border-red-400 hover:bg-red-50"
                    : "border-brand-300 hover:bg-pool-50 hover:border-pool-400"
                )}
              />
              <div className="flex-1 min-w-0">
                <Link
                  href={`/projects/${task.project_id}`}
                  className="text-sm font-medium text-gray-900 hover:text-brand-600 block truncate"
                >
                  {task.title}
                </Link>
                {task.project && (
                  <p className="text-xs text-gray-400 truncate">
                    {task.project.client ? clientFullName(task.project.client) : ""} —{" "}
                    {PROJECT_TYPE_LABELS[task.project.type]}
                  </p>
                )}
                <p className={cn(
                  "text-xs mt-0.5",
                  variant === "overdue" ? "text-red-600" : "text-gray-400"
                )}>
                  {formatDateShort(task.due_date)}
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
                <button onClick={() => onSnooze(task.id, 15)} className="badge bg-brand-50 text-brand-700 cursor-pointer hover:bg-brand-100">15min</button>
                <button onClick={() => onSnooze(task.id, 60)} className="badge bg-brand-50 text-brand-700 cursor-pointer hover:bg-brand-100">1h</button>
                <button onClick={() => onSnoozeTomorrow(task.id)} className="badge bg-brand-50 text-brand-700 cursor-pointer hover:bg-brand-100">Demain</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
