import RequestResetForm from "./RequestResetForm";

type ForgotPasswordPageProps = {
  searchParams: Promise<{ erro?: string }>;
};

export default async function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  const params = await searchParams;

  return (
    <RequestResetForm invalidLink={params.erro === "link_invalido"} />
  );
}
