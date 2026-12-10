import Link from "next/link";

export const metadata = { title: "Termos de Uso e Política de Privacidade · ItaGame" };

// Termos de Uso e Política de Privacidade (LGPD), etapa 7, 10/12/2026.
// Texto-base escrito para a plataforma; vale revisar com um advogado antes de vender em escala.

const ATUALIZADO = "10 de dezembro de 2026";

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-extrabold text-[#1e3a5f]">{titulo}</h2>
      <div className="mt-2 space-y-3 text-justify text-sm leading-relaxed text-neutral-700">{children}</div>
    </section>
  );
}

export default function PaginaTermos() {
  return (
    <main className="min-h-screen bg-[#f0f4f8] px-4 py-10 print:bg-white">
      <article className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-sm sm:p-12 print:shadow-none">
        <Link href="/" className="text-sm font-bold tracking-widest text-[#f5a623] print:hidden">ITA TECNOLOGIA EDUCACIONAL</Link>
        <h1 className="mt-4 text-3xl font-extrabold text-[#1e3a5f]">Termos de Uso e Política de Privacidade</h1>
        <p className="mt-1 text-sm text-neutral-500">ItaGame e Sala Alunos Conectados · atualizado em {ATUALIZADO}</p>

        <Secao titulo="1. Quem somos">
          <p>
            O ItaGame (itagame.itatecnologiaeducacional.tech) e a Sala Alunos Conectados
            (salaalunosconectados.itatecnologiaeducacional.tech) são plataformas educacionais da ITA Tecnologia Educacional,
            de Itapipoca, Ceará. O ItaGame é o painel da escola e dos professores. A Sala é onde os alunos fazem as atividades
            e os jogos.
          </p>
        </Secao>

        <Secao titulo="2. Quem é responsável pelos dados">
          <p>
            Pela Lei Geral de Proteção de Dados (Lei nº 13.709/2018), a escola que usa a plataforma é a controladora dos
            dados dos seus alunos: é ela quem decide cadastrar a turma e para qual finalidade pedagógica. A ITA é a operadora:
            guarda e processa esses dados só para prestar o serviço à escola, seguindo as instruções dela.
          </p>
          <p>
            Para os dados da própria conta (nome, e-mail e senha de coordenadores e professores), a ITA é a controladora.
          </p>
        </Secao>

        <Secao titulo="3. Quais dados guardamos">
          <p><b>Coordenação e professores:</b> nome, e-mail, senha protegida por criptografia, WhatsApp e nome da escola.</p>
          <p>
            <b>Alunos:</b> nome, turma, código de acesso, PIN, foto (só quando a escola tira), presença, pontos, XP, respostas
            das atividades e notas. Não pedimos CPF, endereço, telefone nem e-mail do aluno.
          </p>
          <p>Não guardamos localização das pessoas e não usamos os dados dos alunos para propaganda.</p>
        </Secao>

        <Secao titulo="4. Para que usamos">
          <p>
            Só para a finalidade pedagógica: montar as turmas, registrar presença, aplicar atividades e provas, mostrar o
            desempenho para a escola e manter o ranking e o XP dos alunos dentro da própria escola. Uma escola não vê os dados
            de outra.
          </p>
          <p>
            Alguns textos de atividades e redações podem ser enviados a serviços de inteligência artificial para gerar
            questões ou corrigir. A escola deve evitar escrever dados pessoais dos alunos nesses textos.
          </p>
        </Secao>

        <Secao titulo="5. Dados de crianças e adolescentes">
          <p>
            Como os alunos são menores de idade, a escola se compromete a ter a autorização dos pais ou responsáveis antes de
            cadastrar o aluno e, principalmente, antes de tirar a foto dele. O ItaGame oferece um modelo de autorização para
            imprimir em cada turma (Turma → Autorização dos responsáveis).
          </p>
          <p>
            Os pais ou responsáveis podem pedir, pela escola ou direto à ITA, para ver, corrigir ou apagar os dados do aluno.
          </p>
        </Secao>

        <Secao titulo="6. Segurança e cópia dos dados">
          <p>
            Os dados ficam em servidores protegidos por senha e conexão segura (HTTPS). As senhas são guardadas com
            criptografia. Fazemos cópia de segurança de todos os bancos de dados todos os dias, guardada por 14 dias.
          </p>
        </Secao>

        <Secao titulo="7. Por quanto tempo guardamos">
          <p>
            Enquanto a escola usar a plataforma. Quando a escola encerrar o uso, ela pode pedir a exportação e depois a
            exclusão dos dados dos alunos. As cópias de segurança são apagadas sozinhas em até 14 dias.
          </p>
        </Secao>

        <Secao titulo="8. Regras de uso">
          <p>
            A conta é pessoal. Quem usa se compromete a não cadastrar conteúdo ofensivo, a não tentar acessar dados de outra
            escola e a usar a plataforma só para fins educacionais. O plano da escola é combinado com a ITA e liberado pelo
            período combinado.
          </p>
        </Secao>

        <Secao titulo="9. Contato">
          <p>
            Dúvidas, pedidos sobre dados pessoais ou cancelamento: ITA Tecnologia Educacional, Itapipoca/CE, pelo WhatsApp
            (88) 98841-1890.
          </p>
        </Secao>
      </article>
    </main>
  );
}
