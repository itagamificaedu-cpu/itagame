import "server-only";

// Resultados do Corretor de Provas (Django no PythonAnywhere), lidos pelo ItaGame
// (10/12/2026). O Corretor continua onde está e não é alterado: o ItaGame só lê as
// mesmas APIs que o painel antigo do ITA lia, com a mesma chave (CORRETOR_CHAVE no .env).

export const URL_CORRETOR = "https://correcaoonlineita.pythonanywhere.com";

export type QuestaoCorretor = { acertou: boolean; numero?: number; resposta?: string; gabarito?: string };
export type ResultadoCorretor = {
  aluno: string;
  turma: string;
  avaliacao: string;
  disciplina: string;
  nota: number;
  acertos: number;
  erros: number;
  data: string;
  professor: string;
  questoes_detalhe: QuestaoCorretor[];
};
export type AvaliacaoCorretor = {
  chave: string;
  titulo: string;
  disciplina: string;
  professor: string;
  turmas: string[];
  media: number;
  resultados: ResultadoCorretor[];
};

/** Todos os resultados (dono da plataforma) ou só os do professor pelo e-mail. */
export async function buscarResultadosCorretor(opcoes: { todos: boolean; email: string }) {
  const chave = process.env.CORRETOR_CHAVE;
  if (!chave) return { ok: false as const, erro: "Ligação com o Corretor não configurada." };
  const url = opcoes.todos
    ? `${URL_CORRETOR}/api/resultados-todos/?chave=${encodeURIComponent(chave)}`
    : `${URL_CORRETOR}/api/resultados-professor/?email=${encodeURIComponent(opcoes.email)}&chave=${encodeURIComponent(chave)}`;
  try {
    const r = await fetch(url, { next: { revalidate: 60 }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) return { ok: true as const, resultados: [] as ResultadoCorretor[] };
    const dados = (await r.json()) as Partial<ResultadoCorretor>[];
    const resultados: ResultadoCorretor[] = (Array.isArray(dados) ? dados : []).map((x) => ({
      aluno: String(x.aluno ?? ""),
      turma: String(x.turma ?? ""),
      avaliacao: String(x.avaliacao ?? ""),
      disciplina: String(x.disciplina ?? ""),
      nota: Number.parseFloat(String(x.nota ?? 0).replace(",", ".")) || 0,
      acertos: Number(x.acertos) || 0,
      erros: Number(x.erros) || 0,
      data: String(x.data ?? ""),
      professor: String(x.professor ?? ""),
      questoes_detalhe: Array.isArray(x.questoes_detalhe) ? x.questoes_detalhe : [],
    }));
    return { ok: true as const, resultados };
  } catch {
    return { ok: false as const, erro: "O Corretor não respondeu agora. Tente de novo em alguns segundos." };
  }
}

export function agruparPorAvaliacao(resultados: ResultadoCorretor[]): AvaliacaoCorretor[] {
  const mapa = new Map<string, AvaliacaoCorretor>();
  for (const r of resultados) {
    const chave = `${r.avaliacao}||${r.professor}`;
    let av = mapa.get(chave);
    if (!av) {
      av = { chave, titulo: r.avaliacao, disciplina: r.disciplina, professor: r.professor, turmas: [], media: 0, resultados: [] };
      mapa.set(chave, av);
    }
    av.resultados.push(r);
    if (r.turma && !av.turmas.includes(r.turma)) av.turmas.push(r.turma);
  }
  return [...mapa.values()].map((a) => ({
    ...a,
    media: a.resultados.length ? a.resultados.reduce((s, r) => s + r.nota, 0) / a.resultados.length : 0,
  }));
}

export function acertosErros(r: ResultadoCorretor) {
  if (r.questoes_detalhe.length) {
    const a = r.questoes_detalhe.filter((q) => q.acertou).length;
    return { acertos: a, erros: r.questoes_detalhe.length - a };
  }
  return { acertos: r.acertos, erros: r.erros };
}
