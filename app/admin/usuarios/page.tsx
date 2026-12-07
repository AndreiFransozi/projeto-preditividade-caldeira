"use client";

import { useEffect, useState } from "react";

type Profile = {
  id: string;
  full_name: string;
  company_name: string;
  role: "ceo" | "dev" | "profissional";
  created_at: string;
};

const roleLabels = {
  ceo: "CEO",
  dev: "Desenvolvedor",
  profissional: "Profissional",
};

export default function AdminUsuariosPage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");

  async function loadUsers() {
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/usuarios", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Não foi possível carregar os usuários.");
      }
      setUsers(result.users);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Não foi possível carregar os usuários."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function updateRole(userId: string, role: Profile["role"]) {
    setError("");
    setSavingId(userId);
    try {
      const response = await fetch("/api/usuarios", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Não foi possível alterar o acesso.");
      }
      await loadUsers();
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Não foi possível alterar o acesso."
      );
    } finally {
      setSavingId("");
    }
  }

  return (
    <main className="min-h-screen px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <h1>Usuários e níveis de acesso</h1>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {loading ? (
          <p>Carregando usuários...</p>
        ) : (
          <div className="card">
            {users.map((profile) => (
              <div
                key={profile.id}
                className="flex items-center justify-between gap-4 border-b py-4"
              >
                <div>
                  <strong>{profile.full_name || "Sem nome"}</strong>
                  <p className="sub">
                    {profile.company_name || "Sem empresa"} ·{" "}
                    {roleLabels[profile.role]}
                  </p>
                </div>
                <select
                  aria-label={`Acesso de ${profile.full_name || "usuário"}`}
                  value={profile.role}
                  disabled={savingId === profile.id}
                  onChange={(event) =>
                    updateRole(profile.id, event.target.value as Profile["role"])
                  }
                >
                  <option value="profissional">Profissional</option>
                  <option value="dev">Desenvolvedor</option>
                  <option value="ceo">CEO</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
