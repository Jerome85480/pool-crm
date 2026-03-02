"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { getClients, createClient, getProjectsByClient } from "@/lib/store";
import { Client, LeadSource, LEAD_SOURCE_LABELS } from "@/types";
import { clientFullName, cn } from "@/lib/utils";

export default function ClientsPage() {
  return (
    <Suspense fallback={null}>
      <ClientsPageContent />
    </Suspense>
  );
}

function ClientsPageContent() {
  const searchParams = useSearchParams();
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(searchParams.get("new") === "1");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setClients(getClients());
  }, []);

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.first_name.toLowerCase().includes(q) ||
      c.last_name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.city || "").toLowerCase().includes(q)
    );
  });

  function handleCreated() {
    setClients(getClients());
    setShowForm(false);
  }

  if (!mounted) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Clients</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary text-sm">
          + Nouveau
        </button>
      </div>

      {/* Search */}
      <div className="p-4 pb-2">
        <div className="relative">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
          </svg>
          <input
            type="search"
            placeholder="Rechercher par nom, tél, ville..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10"
          />
        </div>
      </div>

      {/* Client list */}
      <div className="px-4 pb-4">
        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 mb-3">
              <svg className="h-7 w-7 text-brand-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
              </svg>
            </div>
            <p className="text-gray-400 mb-3 text-sm">
              {clients.length === 0 ? "Aucun client" : "Aucun résultat"}
            </p>
            {clients.length === 0 && (
              <button onClick={() => setShowForm(true)} className="btn-primary">
                + Ajouter votre premier client
              </button>
            )}
          </div>
        ) : (
          <ul className="space-y-2">
            {filtered.map((client) => (
              <ClientCard key={client.id} client={client} />
            ))}
          </ul>
        )}
      </div>

      {/* New client form modal */}
      {showForm && (
        <NewClientModal onClose={() => setShowForm(false)} onCreated={handleCreated} />
      )}
    </div>
  );
}

function ClientCard({ client }: { client: Client }) {
  const projectCount = getProjectsByClient(client.id).length;
  return (
    <li>
      <Link
        href={`/clients/${client.id}`}
        className="card flex items-center gap-3 p-4 hover:shadow-md transition-all"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-100 to-pool-100 text-brand-700 font-semibold text-sm">
          {client.first_name.charAt(0)}{client.last_name.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900 truncate">
            {clientFullName(client)}
          </p>
          <p className="text-xs text-gray-400">
            {client.phone}
            {client.city ? ` — ${client.city}` : ""}
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="badge bg-brand-50 text-brand-600">
            {projectCount} projet{projectCount !== 1 ? "s" : ""}
          </span>
        </div>
      </Link>
    </li>
  );
}

function NewClientModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    postal_code: "",
    lead_source: "bouche_a_oreille" as LeadSource,
    tags: [] as string[],
    notes: "",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.last_name.trim() || !form.phone.trim()) return;
    createClient({
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      phone: form.phone.trim(),
      phone2: "",
      email: form.email.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      postal_code: form.postal_code.trim(),
      lead_source: form.lead_source,
      tags: form.tags,
      notes: form.notes.trim(),
    });
    onCreated();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Nouveau client</h2>
          <button onClick={onClose} className="btn-ghost">&#10005;</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Prénom</label>
              <input
                type="text"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                className="input-field"
                placeholder="Jean"
              />
            </div>
            <div>
              <label className="label">Nom *</label>
              <input
                type="text"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                className="input-field"
                required
                placeholder="Dupont"
              />
            </div>
          </div>
          <div>
            <label className="label">Téléphone *</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input-field"
              required
              placeholder="06 12 34 56 78"
            />
          </div>
          <div>
            <label className="label">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field"
              placeholder="jean.dupont@email.com"
            />
          </div>
          <div>
            <label className="label">Adresse</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input-field"
              placeholder="12 rue des Lilas"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Ville</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="input-field"
                placeholder="Aix-en-Provence"
              />
            </div>
            <div>
              <label className="label">Code postal</label>
              <input
                type="text"
                value={form.postal_code}
                onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                className="input-field"
                placeholder="13100"
              />
            </div>
          </div>
          <div>
            <label className="label">Source du lead</label>
            <select
              value={form.lead_source}
              onChange={(e) => setForm({ ...form, lead_source: e.target.value as LeadSource })}
              className="select-field"
            >
              {Object.entries(LEAD_SOURCE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="textarea-field"
              rows={2}
              placeholder="Notes libres..."
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Annuler
            </button>
            <button type="submit" className="btn-primary flex-1">
              Créer le client
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
