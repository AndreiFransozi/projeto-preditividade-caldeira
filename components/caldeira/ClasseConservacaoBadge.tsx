import { getClasseConservacao } from "@/lib/classes-conservacao";

export default function ClasseConservacaoBadge({
  classe,
}: {
  classe: number;
}) {
  const dados = getClasseConservacao(classe);
  if (!dados) return <span aria-label="Classe não informada">—</span>;
  const cores: Record<number, string> = {
    1: "#00B050",
    2: "#BDD7EE",
    3: "#FFFF00",
    4: "#FF0000",
  };

  return (
    <span
      title={dados.descricao}
      aria-label={`Classe ${dados.classe}: ${dados.descricao}`}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold shadow-sm ${dados.cor}`}
      style={{
        backgroundColor: cores[dados.classe],
        border: "2px solid #1e293b",
      }}
    >
      {dados.classe}
    </span>
  );
}
