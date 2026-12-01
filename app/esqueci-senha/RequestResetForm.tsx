"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback": () => void;
          "error-callback": () => void;
        }
      ) => string;
      remove: (widgetId: string) => void;
      reset: (widgetId: string) => void;
    };
  }
}

const genericMessage =
  "Se este e-mail estiver cadastrado, você receberá instruções para redefinir sua senha.";

type RequestResetFormProps = {
  invalidLink: boolean;
};

export default function RequestResetForm({
  invalidLink,
}: RequestResetFormProps) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileContainer = useRef<HTMLDivElement>(null);
  const turnstileWidgetId = useRef<string | null>(null);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!turnstileSiteKey || !turnstileContainer.current) return;

    const renderWidget = () => {
      if (!window.turnstile || !turnstileContainer.current) return;
      turnstileWidgetId.current = window.turnstile.render(
        turnstileContainer.current,
        {
          sitekey: turnstileSiteKey,
          callback: setTurnstileToken,
          "expired-callback": () => setTurnstileToken(""),
          "error-callback": () => setTurnstileToken(""),
        }
      );
    };

    let script: HTMLScriptElement | undefined;
    if (window.turnstile) {
      renderWidget();
    } else {
      script = document.createElement("script");
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = renderWidget;
      document.head.appendChild(script);
    }

    return () => {
      const widgetId = turnstileWidgetId.current;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
      script?.remove();
    };
  }, [turnstileSiteKey]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(
      () => setCooldown((value) => Math.max(value - 1, 0)),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending || cooldown > 0) return;

    setIsSending(true);
    setMessage("");

    try {
      await fetch("/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, turnstileToken }),
      });
    } catch {
      // The response intentionally does not reveal whether the email exists.
    } finally {
      setMessage(genericMessage);
      setCooldown(60);
      setIsSending(false);
      setTurnstileToken("");
      if (turnstileWidgetId.current && window.turnstile) {
        window.turnstile.reset(turnstileWidgetId.current);
      }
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
        <h2>Esqueceu sua senha?</h2>
        <p className="sub">
          Informe seu e-mail para receber as instruções de redefinição.
        </p>
      </div>

      {invalidLink && (
        <p className="auth-error" role="alert">
          Este link é inválido ou expirou. Solicite uma nova redefinição.
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="input-label" htmlFor="reset-email">
            E-mail
          </label>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        {turnstileSiteKey && (
          <div
            ref={turnstileContainer}
            className="form-group"
            aria-label="Verificação anti-robô"
          />
        )}

        {message && (
          <p className="alert-box info" role="status">
            {message}
          </p>
        )}

        <button
          className="btn btn-primary btn-block"
          disabled={
            isSending ||
            cooldown > 0 ||
            Boolean(turnstileSiteKey && !turnstileToken)
          }
        >
          {isSending
            ? "Enviando..."
            : cooldown > 0
              ? `Aguarde ${cooldown}s`
              : "Enviar instruções"}
        </button>
      </form>

      <div className="auth-switch">
        <a className="link-button" href="/login">
          Voltar para o login
        </a>
      </div>
    </div>
  );
}
