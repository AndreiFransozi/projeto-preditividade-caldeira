"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { passwordResetSchema } from "@/lib/password-reset-schema";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback("");

    const validation = passwordResetSchema.safeParse({
      password,
      confirmPassword,
    });
    if (!validation.success) {
      setFeedback(validation.error.issues[0]?.message ?? "Senha inválida.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/auth/password-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });
      const result = await response.json();

      if (response.status === 401) {
        router.replace("/esqueci-senha?erro=link_invalido");
        return;
      }
      if (!response.ok) {
        throw new Error(
          result.error || "Não foi possível atualizar a senha."
        );
      }

      router.replace("/login?senha=atualizada");
      router.refresh();
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a senha."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-box card">
      <img
        className="auth-logo"
        src="/safelife-ai-logo.jpeg"
        alt="SafeLife AI"
      />
      <div className="auth-header">
        <h2>Crie uma nova senha</h2>
        <p className="sub">
          Use no mínimo 12 caracteres, incluindo letras e números.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="input-label" htmlFor="new-password">
            Nova senha
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label className="input-label" htmlFor="confirm-password">
            Confirme a nova senha
          </label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </div>

        {feedback && (
          <p className="auth-error" role="alert">
            {feedback}
          </p>
        )}

        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? "Salvando..." : "Salvar nova senha"}
        </button>
      </form>
    </div>
  );
}
