// Registro da aula: regras que valem no servidor e na tela.

/** O campo de observação do Registro de Aula do Diário Online aceita 300 caracteres. */
export const LIMITE_OBSERVACAO = 300;

export type ItemPlanoLido = {
  periodo: string | null;
  conteudo: string;
  subconteudo: string;
  descricao: string;
};

function limpar(v: string | undefined) {
  return (v ?? "").replace(/\s+/g, " ").trim();
}

/**
 * Lê o plano colado pelo professor. Aceita linhas copiadas do Excel (colunas
 * separadas por tabulação) ou escritas à mão com ponto e vírgula. As três
 * últimas colunas são conteúdo, subconteúdo e descrição; se houver mais
 * colunas antes, a primeira é o período. Com só duas colunas, a descrição
 * repete o subconteúdo. A linha de títulos é ignorada.
 */
export function lerItensDoPlano(texto: string): ItemPlanoLido[] {
  const itens: ItemPlanoLido[] = [];
  for (const linhaBruta of texto.split(/\r?\n/)) {
    if (!linhaBruta.trim()) continue;
    const colunas = (linhaBruta.includes("\t") ? linhaBruta.split("\t") : linhaBruta.split(";")).map(limpar);
    while (colunas.length && !colunas[colunas.length - 1]) colunas.pop();
    if (colunas.length < 2) continue;

    const juntas = colunas.join(" ").toLowerCase();
    if (juntas.includes("subconteúdo") && juntas.includes("conteúdo") && colunas.length <= 7 && itens.length === 0) {
      continue; // linha de títulos
    }

    let periodo: string | null = null;
    let conteudo: string;
    let subconteudo: string;
    let descricao: string;
    if (colunas.length === 2) {
      [conteudo, subconteudo] = colunas;
      descricao = subconteudo;
    } else {
      [conteudo, subconteudo, descricao] = colunas.slice(-3);
      if (colunas.length >= 4) periodo = colunas[0] || null;
    }
    if (!conteudo || !subconteudo) continue;
    itens.push({
      periodo: periodo?.slice(0, 40) ?? null,
      conteudo: conteudo.slice(0, 200),
      subconteudo: subconteudo.slice(0, 300),
      descricao: (descricao || subconteudo).slice(0, 1000),
    });
  }
  return itens.slice(0, 300);
}

/** Corta no limite sem quebrar palavra no meio. */
export function cortarObservacao(texto: string, limite = LIMITE_OBSERVACAO) {
  const t = texto.replace(/\s+/g, " ").trim();
  if (t.length <= limite) return t;
  const corte = t.slice(0, limite - 1);
  const ultimoEspaco = corte.lastIndexOf(" ");
  return `${(ultimoEspaco > limite * 0.6 ? corte.slice(0, ultimoEspaco) : corte).replace(/[,;:]$/, "")}.`;
}

/** Nome da turma para mostrar: junta a série quando ela é só a letra (ex.: "8ANO" + "B"). */
export function nomeDaTurma(t: { nome: string; serie: string }) {
  return t.serie && t.serie.trim().length <= 2 ? `${t.nome} ${t.serie.trim()}` : t.nome;
}
