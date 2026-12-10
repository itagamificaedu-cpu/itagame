import Link from "next/link";
import { exigirAssinaturaAtiva } from "@/lib/acessoDados";
import { prisma } from "@/lib/prisma";
import { filtroTurmas } from "@/lib/turmasColaborador";
import { diaDe, hojeFortaleza, paraData } from "@/lib/datasPresenca";
import {
  apagarAgendamento, apagarAtividadeMaker, apagarEquipamento, criarAgendamento, criarAtividadeMaker, criarEquipamento,
  mudarStatusAgendamento, mudarStatusAtividadeMaker, mudarStatusEquipamento, salvarConfigSalaMaker, salvarInscricoes,
} from "@/app/actions/salaMaker";

// Sala Maker no ItaGame (10/12/2026), trazida do painel antigo do ITA.

const ABAS = [
  { id: "painel", rotulo: "🏠 Painel Geral" },
  { id: "inscricoes", rotulo: "📋 Inscrições" },
  { id: "agendamento", rotulo: "📅 Agendamento" },
  { id: "atividades", rotulo: "🛠️ Atividades e Projetos" },
  { id: "presenca", rotulo: "📊 Presença" },
  { id: "equipamentos", rotulo: "⚙️ Equipamentos" },
] as const;

const COR_AG: Record<string, string> = { aprovado: "#16a34a", pendente: "#ca8a04", recusado: "#dc2626", cancelado: "#6b7280", concluido: "#2563eb" };
const ROT_AG: Record<string, string> = { aprovado: "Aprovado", pendente: "Pendente", recusado: "Recusado", cancelado: "Cancelado", concluido: "Concluído" };
const ROT_AT: Record<string, string> = { planejada: "Planejada", andamento: "Em andamento", concluida: "Concluída" };
const ROT_EQ: Record<string, string> = { disponivel: "Disponível", em_uso: "Em uso", manutencao: "Em manutenção", quebrado: "Quebrado" };
const COR_EQ: Record<string, string> = { disponivel: "#16a34a", em_uso: "#2563eb", manutencao: "#ca8a04", quebrado: "#dc2626" };
const campo = "w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm";
const cartao = "rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5";

function semanaDe(dia: string) {
  const d = paraData(dia);
  const inicio = new Date(d.getTime() - d.getUTCDay() * 86400000);
  return Array.from({ length: 7 }, (_, i) => diaDe(new Date(inicio.getTime() + i * 86400000)));
}

export default async function PaginaSalaMaker({ searchParams }: { searchParams: Promise<{ aba?: string; turma?: string }> }) {
  const sessao = await exigirAssinaturaAtiva();
  const { aba: abaP, turma: turmaP } = await searchParams;
  const aba = ABAS.some((a) => a.id === abaP) ? abaP! : "painel";
  const uid = sessao.userId;
  const hoje = hojeFortaleza();
  const semana = semanaDe(hoje);

  const [config, agendamentos, atividades, equipamentos, inscricoes, turmas] = await Promise.all([
    prisma.salaMakerConfig.findUnique({ where: { professorId: uid } }),
    prisma.salaMakerAgendamento.findMany({ where: { professorId: uid }, orderBy: [{ data: "desc" }, { inicio: "asc" }], take: 200 }),
    prisma.salaMakerAtividade.findMany({ where: { professorId: uid }, orderBy: { criadaEm: "desc" } }),
    prisma.salaMakerEquipamento.findMany({ where: { professorId: uid }, orderBy: { nome: "asc" } }),
    prisma.salaMakerInscricao.findMany({ where: { professorId: uid }, select: { alunoId: true } }),
    prisma.turma.findMany({ where: { professorId: uid, ...filtroTurmas(sessao) }, orderBy: { nome: "asc" }, select: { id: true, nome: true, serie: true, alunos: { orderBy: { nome: "asc" }, select: { id: true, nome: true, foto: true } } } }),
  ]);
  const inscritos = new Set(inscricoes.map((i) => i.alunoId));
  const alunosInscritos = turmas.flatMap((t) => t.alunos.filter((a) => inscritos.has(a.id)).map((a) => ({ ...a, turma: t.nome })));
  const agSemana = agendamentos.filter((a) => semana.includes(diaDe(a.data)) && a.status !== "cancelado" && a.status !== "recusado");
  const presencasHoje = alunosInscritos.length
    ? await prisma.presenca.findMany({ where: { alunoId: { in: alunosInscritos.map((a) => a.id) }, data: paraData(hoje) }, select: { alunoId: true, status: true } })
    : [];
  const presHoje = new Map(presencasHoje.map((p) => [p.alunoId, p.status]));
  const turmaSel = turmas.find((t) => t.id === turmaP) ?? turmas[0];

  const cards = [
    { r: "Alunos inscritos", v: alunosInscritos.length, i: "🎓", c: "#1e3a5f" },
    { r: "Turmas", v: turmas.length, i: "👥", c: "#f5a623" },
    { r: "Agendamentos esta semana", v: agSemana.length, i: "📅", c: "#16a34a" },
    { r: "Atividades em andamento", v: atividades.filter((a) => a.status === "andamento").length, i: "🛠️", c: "#7c3aed" },
    { r: "Equipamentos disponíveis", v: equipamentos.filter((e) => e.status === "disponivel").reduce((s, e) => s + e.quantidade, 0), i: "🖨️", c: "#2563eb" },
  ];

  return (
    <main className="px-4 pb-12 pt-6 sm:px-8 lg:pt-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-extrabold text-[#1e3a5f]">🔧 {config?.nome ?? "Sala Maker"}</h1>
        <p className="text-neutral-500">{config?.descricao ?? "Inovação e tecnologia"}</p>

        <nav className="mt-5 flex gap-1 overflow-x-auto border-b border-neutral-200">
          {ABAS.map((a) => (
            <Link key={a.id} href={`/painel/sala-maker?aba=${a.id}`} scroll={false}
              className={`whitespace-nowrap border-b-[3px] px-4 py-3 text-sm font-bold ${aba === a.id ? "border-[#f5a623] text-[#1e3a5f]" : "border-transparent text-neutral-500 hover:text-[#1e3a5f]"}`}>{a.rotulo}</Link>
          ))}
        </nav>

        <div className="mt-6">
          {aba === "painel" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {cards.map((k) => (
                  <div key={k.r} className="rounded-2xl border-l-4 bg-white p-5 shadow-sm" style={{ borderColor: k.c }}>
                    <div className="flex items-center justify-between"><span className="text-2xl">{k.i}</span><span className="text-3xl font-extrabold text-[#1e3a5f]">{k.v}</span></div>
                    <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-neutral-500">{k.r}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1e3a5f] px-6 py-4 text-white">
                  <p className="text-lg font-extrabold">📅 Calendário da semana</p>
                  <p className="text-sm text-white/70">{paraData(semana[0]).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" })} a {paraData(semana[6]).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })}</p>
                </div>
                <div className="grid grid-cols-7 divide-x divide-neutral-100">
                  {semana.map((dia) => {
                    const d = paraData(dia);
                    const doDia = agendamentos.filter((a) => diaDe(a.data) === dia);
                    return (
                      <div key={dia} className={`min-h-[160px] ${dia === hoje ? "bg-[#eff6ff]" : ""}`}>
                        <div className="border-b border-neutral-100 py-3 text-center">
                          <p className="text-xs font-bold uppercase text-neutral-500">{d.toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" }).replace(".", "")}</p>
                          <p className="text-lg font-extrabold text-[#1e3a5f]">{d.getUTCDate()}</p>
                        </div>
                        <div className="space-y-1 p-1.5">
                          {doDia.length === 0 ? <p className="pt-4 text-center text-neutral-300">—</p> : doDia.map((a) => (
                            <div key={a.id} className="rounded-md border-l-4 bg-neutral-50 px-1.5 py-1 text-[11px]" style={{ borderColor: COR_AG[a.status] }}>
                              <b>{a.inicio}–{a.fim}</b><br />{a.turma}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2 border-t border-neutral-100 p-4">
                  {Object.entries(ROT_AG).map(([k, v]) => <span key={k} className="rounded-md border px-2 py-0.5 text-xs" style={{ color: COR_AG[k], borderColor: COR_AG[k] }}>{v}</span>)}
                </div>
              </div>
              <form action={salvarConfigSalaMaker} className={`${cartao} mt-6 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end`}>
                <label className="text-sm">Nome da sala<input name="nome" defaultValue={config?.nome ?? "Sala Maker"} className={campo} /></label>
                <label className="text-sm">Subtítulo<input name="descricao" defaultValue={config?.descricao ?? "Inovação e tecnologia"} className={campo} /></label>
                <button className="rounded-lg bg-[#1e3a5f] px-4 py-2 text-sm font-bold text-white">Salvar</button>
              </form>
            </>
          )}

          {aba === "inscricoes" && (
            <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
              <div className={cartao}>
                <p className="font-bold text-[#1e3a5f]">Inscrever alunos</p>
                {turmas.length === 0 ? <p className="mt-2 text-sm text-neutral-500">Cadastre uma turma em Turmas e alunos primeiro.</p> : (
                  <>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {turmas.map((t) => (
                        <Link key={t.id} href={`/painel/sala-maker?aba=inscricoes&turma=${t.id}`} scroll={false}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold ${t.id === turmaSel?.id ? "bg-[#1e3a5f] text-white" : "bg-[#f0f4f8] text-[#1e3a5f]"}`}>{t.nome}</Link>
                      ))}
                    </div>
                    {turmaSel && (
                      <form action={salvarInscricoes} className="mt-4">
                        <input type="hidden" name="turmaId" value={turmaSel.id} />
                        <div className="max-h-96 space-y-1 overflow-y-auto">
                          {turmaSel.alunos.map((a) => (
                            <label key={a.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-[#f8fafc]">
                              <input type="checkbox" name="aluno" value={a.id} defaultChecked={inscritos.has(a.id)} /> {a.nome}
                            </label>
                          ))}
                        </div>
                        <button className="mt-3 w-full rounded-lg bg-[#f5a623] py-2.5 text-sm font-bold text-white">Salvar inscrições de {turmaSel.nome}</button>
                      </form>
                    )}
                  </>
                )}
              </div>
              <div className={cartao}>
                <p className="font-bold text-[#1e3a5f]">Inscritos ({alunosInscritos.length})</p>
                {alunosInscritos.length === 0 ? <p className="mt-2 text-sm text-neutral-400">Nenhum aluno inscrito ainda.</p> : (
                  <ul className="mt-3 divide-y divide-neutral-100 text-sm">
                    {alunosInscritos.map((a) => <li key={a.id} className="flex justify-between py-2"><span>{a.nome}</span><span className="text-xs text-neutral-500">{a.turma}</span></li>)}
                  </ul>
                )}
              </div>
            </div>
          )}

          {aba === "agendamento" && (
            <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
              <form action={criarAgendamento} className={`${cartao} space-y-3`}>
                <p className="font-bold text-[#1e3a5f]">Novo agendamento</p>
                <label className="block text-sm">Data<input type="date" name="data" required defaultValue={hoje} className={campo} /></label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-sm">Início<input type="time" name="inicio" required defaultValue="07:00" className={campo} /></label>
                  <label className="text-sm">Fim<input type="time" name="fim" required defaultValue="08:40" className={campo} /></label>
                </div>
                <label className="block text-sm">Turma<input name="turma" list="turmas-maker" required className={campo} /></label>
                <datalist id="turmas-maker">{turmas.map((t) => <option key={t.id} value={t.nome} />)}</datalist>
                <label className="block text-sm">Responsável<input name="responsavel" className={campo} /></label>
                <label className="block text-sm">Finalidade<textarea name="finalidade" rows={2} className={campo} /></label>
                <button className="w-full rounded-lg bg-[#1e3a5f] py-2.5 text-sm font-bold text-white">Agendar</button>
              </form>
              <div className={cartao}>
                <p className="font-bold text-[#1e3a5f]">Agendamentos</p>
                {agendamentos.length === 0 ? <p className="mt-2 text-sm text-neutral-400">Nenhum agendamento.</p> : (
                  <ul className="mt-3 divide-y divide-neutral-100">
                    {agendamentos.map((a) => (
                      <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                        <span className="min-w-0">
                          <b className="text-[#1e3a5f]">{paraData(diaDe(a.data)).toLocaleDateString("pt-BR", { timeZone: "UTC" })} · {a.inicio}–{a.fim}</b> · {a.turma}
                          <span className="block text-xs text-neutral-500">{[a.responsavel, a.finalidade].filter(Boolean).join(" · ")}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="rounded-md px-2 py-0.5 text-xs font-bold text-white" style={{ background: COR_AG[a.status] }}>{ROT_AG[a.status]}</span>
                          {["concluido", "cancelado"].map((s) => s !== a.status && (
                            <form key={s} action={mudarStatusAgendamento.bind(null, a.id, s)}><button className="rounded-md border px-2 py-0.5 text-xs text-neutral-600">{ROT_AG[s]}</button></form>
                          ))}
                          <form action={apagarAgendamento.bind(null, a.id)}><button className="px-1 text-xs text-red-500" title="Apagar">🗑️</button></form>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {aba === "atividades" && (
            <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
              <form action={criarAtividadeMaker} className={`${cartao} space-y-3`}>
                <p className="font-bold text-[#1e3a5f]">Nova atividade ou projeto</p>
                <label className="block text-sm">Título<input name="titulo" required className={campo} /></label>
                <label className="block text-sm">Descrição<textarea name="descricao" rows={3} className={campo} /></label>
                <label className="block text-sm">Turma<input name="turma" list="turmas-maker2" className={campo} /></label>
                <datalist id="turmas-maker2">{turmas.map((t) => <option key={t.id} value={t.nome} />)}</datalist>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-sm">Início<input type="date" name="inicio" className={campo} /></label>
                  <label className="text-sm">Fim<input type="date" name="fim" className={campo} /></label>
                </div>
                <label className="block text-sm">Situação
                  <select name="status" defaultValue="andamento" className={campo}>{Object.entries(ROT_AT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                </label>
                <button className="w-full rounded-lg bg-[#1e3a5f] py-2.5 text-sm font-bold text-white">Criar</button>
              </form>
              <div className="space-y-3">
                {atividades.length === 0 && <div className={`${cartao} text-sm text-neutral-400`}>Nenhuma atividade ainda.</div>}
                {atividades.map((a) => (
                  <div key={a.id} className={`${cartao} border-l-4 ${a.status === "concluida" ? "border-[#16a34a]" : a.status === "andamento" ? "border-[#7c3aed]" : "border-[#f5a623]"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-extrabold text-[#1e3a5f]">{a.titulo}</p>
                        <p className="text-xs text-neutral-500">{[a.turma, a.inicio && `de ${paraData(diaDe(a.inicio)).toLocaleDateString("pt-BR", { timeZone: "UTC" })}`, a.fim && `até ${paraData(diaDe(a.fim)).toLocaleDateString("pt-BR", { timeZone: "UTC" })}`].filter(Boolean).join(" · ")}</p>
                      </div>
                      <span className="flex gap-1">
                        {Object.entries(ROT_AT).map(([k, v]) => (
                          <form key={k} action={mudarStatusAtividadeMaker.bind(null, a.id, k)}>
                            <button className={`rounded-md px-2 py-0.5 text-xs font-bold ${a.status === k ? "bg-[#1e3a5f] text-white" : "border text-neutral-500"}`}>{v}</button>
                          </form>
                        ))}
                        <form action={apagarAtividadeMaker.bind(null, a.id)}><button className="px-1 text-xs text-red-500" title="Apagar">🗑️</button></form>
                      </span>
                    </div>
                    {a.descricao && <p className="mt-2 whitespace-pre-line text-justify text-sm text-neutral-600">{a.descricao}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {aba === "presenca" && (
            <div className={cartao}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-bold text-[#1e3a5f]">Presença de hoje dos alunos inscritos</p>
                <div className="flex gap-2">
                  <Link href="/painel/presenca" className="rounded-lg bg-[#1e3a5f] px-3 py-2 text-xs font-bold text-white">📋 Fazer chamada</Link>
                  <Link href="/painel/presenca/scanner" className="rounded-lg bg-[#f5a623] px-3 py-2 text-xs font-bold text-white">📷 Scanner</Link>
                </div>
              </div>
              {alunosInscritos.length === 0 ? <p className="mt-3 text-sm text-neutral-400">Inscreva alunos na aba Inscrições.</p> : (
                <ul className="mt-3 divide-y divide-neutral-100 text-sm">
                  {alunosInscritos.map((a) => {
                    const s = presHoje.get(a.id);
                    return (
                      <li key={a.id} className="flex items-center justify-between py-2">
                        <span>{a.nome} <span className="text-xs text-neutral-400">· {a.turma}</span></span>
                        <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${s === "presente" ? "bg-[#dcfce7] text-[#15803d]" : s === "falta" ? "bg-[#fee2e2] text-[#b91c1c]" : s === "justificada" ? "bg-[#fef3c7] text-[#a16207]" : "bg-neutral-100 text-neutral-400"}`}>{s ? s : "sem marcar"}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {aba === "equipamentos" && (
            <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
              <form action={criarEquipamento} className={`${cartao} space-y-3`}>
                <p className="font-bold text-[#1e3a5f]">Novo equipamento</p>
                <label className="block text-sm">Nome<input name="nome" required placeholder="Impressora 3D Bambu A1" className={campo} /></label>
                <div className="grid grid-cols-[1fr_90px] gap-2">
                  <label className="text-sm">Categoria<input name="categoria" placeholder="Impressão 3D" className={campo} /></label>
                  <label className="text-sm">Qtd.<input type="number" name="quantidade" min={1} defaultValue={1} className={campo} /></label>
                </div>
                <label className="block text-sm">Observação<input name="observacao" className={campo} /></label>
                <button className="w-full rounded-lg bg-[#1e3a5f] py-2.5 text-sm font-bold text-white">Cadastrar</button>
              </form>
              <div className={cartao}>
                <p className="font-bold text-[#1e3a5f]">Equipamentos</p>
                {equipamentos.length === 0 ? <p className="mt-2 text-sm text-neutral-400">Nenhum equipamento cadastrado.</p> : (
                  <ul className="mt-3 divide-y divide-neutral-100">
                    {equipamentos.map((e) => (
                      <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                        <span className="min-w-0"><b className="text-[#1e3a5f]">{e.nome}</b> <span className="text-neutral-500">× {e.quantidade}</span>
                          <span className="block text-xs text-neutral-500">{[e.categoria, e.observacao].filter(Boolean).join(" · ")}</span></span>
                        <span className="flex flex-wrap items-center gap-1">
                          {Object.entries(ROT_EQ).map(([k, v]) => (
                            <form key={k} action={mudarStatusEquipamento.bind(null, e.id, k)}>
                              <button className="rounded-md px-2 py-0.5 text-xs font-bold" style={e.status === k ? { background: COR_EQ[k], color: "#fff" } : { border: "1px solid #e5e7eb", color: "#6b7280" }}>{v}</button>
                            </form>
                          ))}
                          <form action={apagarEquipamento.bind(null, e.id)}><button className="px-1 text-xs text-red-500" title="Apagar">🗑️</button></form>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
