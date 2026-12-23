import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  return (
    <LoginForm
      nextPath="/caracterizacao-equipamento"
      passwordUpdated={params.senha === "atualizada"}
    />
  );
}
