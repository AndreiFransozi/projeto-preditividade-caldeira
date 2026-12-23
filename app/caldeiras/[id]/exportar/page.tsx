import type { Metadata } from "next";
import ExportarCaldeira from "@/components/caldeira/ExportarCaldeira";

export const metadata: Metadata = {
  title: "Exportar dados da caldeira",
  description: "Exporte o cadastro completo de uma caldeira selecionada.",
};

export default function ExportarCaldeiraPage() {
  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-4xl">
        <ExportarCaldeira />
      </div>
    </main>
  );
}
