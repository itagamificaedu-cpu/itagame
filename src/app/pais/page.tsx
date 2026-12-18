import { redirect } from "next/navigation";
import { responsavelLogado } from "@/lib/paisSessao";
import FormEntrarPais from "./FormEntrarPais";

export const metadata = { title: "Portal dos Pais · ItaGame" };

// Portal dos Pais (18/12/2026): entrada com o código e a senha da carta de acesso.
export default async function PaginaEntrarPais() {
  if (await responsavelLogado()) redirect("/pais/painel");
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#1e3a5f] to-[#0f2440] px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white p-7 shadow-xl">
        <p className="text-center text-5xl">👨‍👩‍👧</p>
        <h1 className="mt-2 text-center text-2xl font-extrabold text-[#1e3a5f]">Portal dos Pais</h1>
        <p className="mt-1 text-center text-sm text-neutral-500">Notas, frequência, ocorrências e avisos da escola do seu filho.</p>
        <FormEntrarPais />
        <p className="mt-5 text-justify text-xs text-neutral-400">
          O código e a senha estão na carta de acesso que a escola entregou. Esqueceu? Peça uma senha nova na escola.
        </p>
      </div>
    </main>
  );
}
