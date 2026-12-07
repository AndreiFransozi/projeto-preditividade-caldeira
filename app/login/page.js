import LoginForm from "./LoginForm";

function getSafeNextPath(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/minhas-caldeiras";
  }

  try {
    const destination = new URL(value, "https://safelife.local");
    if (
      destination.origin !== "https://safelife.local" ||
      destination.pathname === "/" ||
      destination.pathname === "/login" ||
      destination.pathname === "/cadastro" ||
      destination.pathname.startsWith("/api/") ||
      destination.pathname.startsWith("/auth/")
    ) {
      return "/minhas-caldeiras";
    }
  } catch {
    return "/minhas-caldeiras";
  }

  return value;
}

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  return (
    <LoginForm
      nextPath={getSafeNextPath(params.next)}
      passwordUpdated={params.senha === "atualizada"}
    />
  );
}
