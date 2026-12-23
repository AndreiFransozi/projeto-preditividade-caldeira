import type { Metadata } from "next";
import RelatoriosCaldeira from "@/components/caldeira/RelatoriosCaldeira";

export const metadata: Metadata = {
  title: "Inspeções, regiões e sub-regiões",
  description: "Consulte os registros de uma caldeira selecionada.",
};

export default function RelatoriosCaldeiraPage() {
  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-7xl">
        <RelatoriosCaldeira />
      </div>
    </main>
  );
}
