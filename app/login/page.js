"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [mode, setMode] = useState("login");
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("error");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.has("error")) {
      setFeedback(
        "Não foi possível confirmar seu cadastro. Tente entrar novamente ou solicite um novo link."
      );
    }
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setFeedback("");

    try {
      if (mode === "forgot") {
        const supabase = createClient();
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/redefinir-senha`,
        });
        if (error) throw error;

        setFeedbackType("info");
        setFeedback(
          "Se houver uma conta associada a este e-mail, enviaremos um link para redefinir a senha."
        );
        return;
      } else if (mode === "login") {
        if (email.includes("@")) {
          const supabase = createClient();
          const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) throw error;
        } else {
          const response = await fetch("/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: email, password }),
          });
          const result = await response.json();
          if (!response.ok) {
            throw new Error(result.error || "Não foi possível entrar.");
          }
        }
      } else {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: fullName,
              company_name: companyName,
            },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setFeedbackType("info");
          setFeedback(
            "Conta criada. Verifique seu e-mail para confirmar o cadastro antes de entrar."
          );
          setLoading(false);
          return;
        }
      }

      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setFeedbackType("error");
      setFeedback(
        error instanceof Error
          ? error.message
          : "Não foi possível concluir a autenticação."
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
        <h2>
          {mode === "login"
            ? "Acesso do Proprietário"
            : mode === "signup"
              ? "Cadastro de Proprietário"
              : "Redefinir senha"}
        </h2>
        <p className="sub">
          {mode === "login"
            ? "Entre para monitorar suas caldeiras e telemetria em tempo real"
            : mode === "signup"
              ? "Cadastre-se para gerenciar seus equipamentos e dados operacionais"
              : "Informe seu e-mail e enviaremos um link para criar uma nova senha"}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        {mode === "signup" && (
          <>
            <div className="form-group">
              <label className="input-label">Nome Completo / Responsável</label>
              <input
                type="text"
                placeholder="Ex: Carlos Silva"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="input-label">Empresa / Unidade Fabril</label>
              <input
                type="text"
                placeholder="Ex: Indústria Alimentícia Beta"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
          </>
        )}

        <div className="form-group">
          <label className="input-label">
            {mode === "login" ? "E-mail ou nome de usuário" : "E-mail"}
          </label>
          <input
            type={mode === "login" ? "text" : "email"}
            autoComplete={mode === "login" ? "username" : "email"}
            placeholder={
              mode === "login"
                ? "seu@email.com ou devsafelife"
                : "seu@email.com"
            }
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        {mode !== "forgot" && (
          <div className="form-group">
            <label className="input-label">Senha</label>
            <input
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>
        )}

        {feedback && (
          <p
            className={feedbackType === "info" ? "alert-box info" : "auth-error"}
            role={feedbackType === "info" ? "status" : "alert"}
          >
            {feedback}
          </p>
        )}

        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading
            ? "Processando..."
            : mode === "login"
              ? "Entrar no Painel"
              : mode === "signup"
                ? "Criar Minha Conta de Proprietário"
                : "Enviar link de redefinição"}
        </button>
      </form>

      <div className="auth-switch">
        <button
          type="button"
          className="link-button"
          onClick={() => {
            setFeedback("");
            setMode(mode === "signup" || mode === "forgot" ? "login" : "signup");
          }}
        >
          {mode === "signup"
            ? "Já possui conta? Faça login aqui"
            : mode === "forgot"
              ? "Voltar para o login"
              : "Não tem conta? Cadastre-se como proprietário"}
        </button>
        {mode === "login" && (
          <p>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setFeedback("");
                if (!email.includes("@")) setEmail("");
                setMode("forgot");
              }}
            >
              Esqueceu a senha? Redefinir
            </button>
          </p>
        )}
      </div>

      <div className="auth-footer-tag">
         Monitoramento preditivo com conformidade NR-13
      </div>
    </div>
  );
}
