import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="auth-box card">
      <img
        className="auth-logo"
        src="/safelife-ai-logo.jpeg"
        alt="SafeLife AI"
      />
      <div className="auth-header">
        <h2>Acesso do Proprietário</h2>
        <p className="sub">
          Entre para monitorar suas caldeiras e telemetria em tempo real
        </p>
      </div>

      <Link className="btn btn-primary btn-block" href="/dashboard">
        Continuar
      </Link>

      <div className="auth-footer-tag">
        Monitoramento preditivo com conformidade NR-13
      </div>
    </div>
  );
}
