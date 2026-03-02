"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getTemplates, createTemplate, deleteTemplate } from "@/lib/store";
import { MessageTemplate } from "@/types";
import { createClient, isSupabaseConfigured } from "@/lib/supabase";
import { localLogout } from "@/lib/localAuth";

const DEFAULT_TEMPLATES = [
  {
    category: "Relance devis",
    title: "Relance devis J+2",
    content: `Bonjour {client.nom},\n\nSuite à notre rencontre et au devis que je vous ai transmis pour votre projet de {projet.type}, je souhaitais savoir si vous aviez des questions ou besoin de précisions.\n\nJe reste à votre disposition.\n\nCordialement,`,
  },
  {
    category: "Relance devis",
    title: "Relance devis J+7",
    content: `Bonjour {client.nom},\n\nJe reviens vers vous concernant le devis pour votre {projet.type}. Avez-vous pu en prendre connaissance ?\n\nN'hésitez pas à me contacter si vous souhaitez en discuter ou ajuster certains points.\n\nBien cordialement,`,
  },
  {
    category: "RDV",
    title: "Confirmation RDV",
    content: `Bonjour {client.nom},\n\nJe vous confirme notre rendez-vous le {rdv.date} à {rdv.heure} à l'adresse suivante :\n{client.adresse}\n\nÀ bientôt !`,
  },
  {
    category: "Suivi chantier",
    title: "Démarrage chantier",
    content: `Bonjour {client.nom},\n\nJe vous informe que les travaux pour votre {projet.type} débuteront le {chantier.debut}.\n\nN'hésitez pas à me contacter en cas de question.\n\nCordialement,`,
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [showNewTemplate, setShowNewTemplate] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      if (isSupabaseConfigured) {
        const supabase = createClient();
        await supabase.auth.signOut();
      } else {
        localLogout();
      }
      router.push("/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    setMounted(true);
    const existing = getTemplates();
    if (existing.length === 0) {
      for (const t of DEFAULT_TEMPLATES) {
        createTemplate(t);
      }
    }
    setTemplates(getTemplates());
  }, []);

  function handleCopy(content: string, id: string) {
    navigator.clipboard.writeText(content);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  }

  function handleDelete(id: string) {
    if (confirm("Supprimer ce modèle ?")) {
      deleteTemplate(id);
      setTemplates(getTemplates());
    }
  }

  function handleCreated() {
    setTemplates(getTemplates());
    setShowNewTemplate(false);
  }

  if (!mounted) return null;

  // Group by category
  const grouped: Record<string, MessageTemplate[]> = {};
  for (const t of templates) {
    if (!grouped[t.category]) grouped[t.category] = [];
    grouped[t.category].push(t);
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Réglages</h1>
      </div>

      <div className="p-4 space-y-6">
        {/* Message Templates */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">Modèles de messages</h2>
            <button onClick={() => setShowNewTemplate(true)} className="btn-primary text-sm">
              + Nouveau
            </button>
          </div>
          <p className="text-xs text-gray-400 mb-4">
            Copiez un modèle pour le coller dans SMS, WhatsApp ou email. Les variables entre {"{"}accolades{"}"} sont à remplacer manuellement.
          </p>

          {showNewTemplate && (
            <NewTemplateForm onClose={() => setShowNewTemplate(false)} onCreated={handleCreated} />
          )}

          {Object.entries(grouped).map(([category, tpls]) => (
            <div key={category} className="mb-4">
              <h3 className="section-title mb-2">{category}</h3>
              <ul className="space-y-2">
                {tpls.map((tpl) => (
                  <li key={tpl.id} className="card p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="text-sm font-semibold text-gray-900">{tpl.title}</h4>
                      <button onClick={() => handleDelete(tpl.id)} className="btn-ghost text-xs text-red-500">
                        Suppr.
                      </button>
                    </div>
                    <p className="text-sm text-gray-600 whitespace-pre-wrap mb-3 bg-gray-50 rounded-xl p-3">
                      {tpl.content}
                    </p>
                    <button
                      onClick={() => handleCopy(tpl.content, tpl.id)}
                      className={`btn-secondary w-full text-sm ${
                        copied === tpl.id ? "!bg-pool-50 !text-pool-700 !border-pool-300" : ""
                      }`}
                    >
                      {copied === tpl.id ? "Copié !" : "Copier le message"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Logout */}
        <section>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
          >
            {loggingOut ? (
              <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
              </svg>
            )}
            {loggingOut ? "Déconnexion..." : "Se déconnecter"}
          </button>
        </section>

        {/* App info */}
        <section className="card p-4 bg-gradient-to-br from-brand-50 to-pool-50">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm">
              <svg className="h-5 w-5 text-brand-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 17.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
              </svg>
            </div>
            <div>
              <h2 className="font-semibold text-gray-900">PoolCRM</h2>
              <p className="text-xs text-gray-500">v0.1.0</p>
            </div>
          </div>
          <p className="text-sm text-gray-500">Mini-CRM pour commerciaux piscines & spas</p>
          <p className="text-xs text-gray-400 mt-2">Données stockées localement sur cet appareil</p>
        </section>
      </div>
    </div>
  );
}

function NewTemplateForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    category: "Relance devis",
    title: "",
    content: "",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;
    createTemplate({
      category: form.category.trim(),
      title: form.title.trim(),
      content: form.content.trim(),
    });
    onCreated();
  }

  return (
    <div className="card p-4 mb-4 space-y-3">
      <h3 className="text-sm font-semibold">Nouveau modèle</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="label">Catégorie</label>
          <input
            type="text"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="input-field"
            placeholder="Relance devis, RDV, Suivi chantier..."
          />
        </div>
        <div>
          <label className="label">Titre</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="input-field"
            required
            placeholder="Relance devis J+7"
          />
        </div>
        <div>
          <label className="label">Contenu</label>
          <textarea
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            className="textarea-field"
            rows={6}
            required
            placeholder="Bonjour {client.nom},..."
          />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Annuler</button>
          <button type="submit" className="btn-primary flex-1">Créer</button>
        </div>
      </form>
    </div>
  );
}
