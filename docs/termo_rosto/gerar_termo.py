# Gera o termo de autorização dos responsáveis para a Chamada por Rosto (16/12/2026).
# Saída: public/termo-autorizacao-rosto.pdf (link na tela Presença > Chamada por rosto do ItaGame)
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_JUSTIFY, TA_CENTER
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

FONTES = 'C:/Windows/Fonts/'
pdfmetrics.registerFont(TTFont('Texto', FONTES + 'arial.ttf'))
pdfmetrics.registerFont(TTFont('Texto-B', FONTES + 'arialbd.ttf'))
from reportlab.lib.fonts import addMapping
addMapping('Texto', 0, 0, 'Texto')
addMapping('Texto', 1, 0, 'Texto-B')

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
SAIDA = os.path.join(RAIZ, 'public', 'termo-autorizacao-rosto.pdf')

AZUL = colors.HexColor('#1e3a8a')
texto = ParagraphStyle('t', fontName='Texto', fontSize=9.8, leading=13.2, alignment=TA_JUSTIFY, spaceAfter=3)
titulo = ParagraphStyle('ti', fontName='Texto-B', fontSize=13.5, leading=17, alignment=TA_CENTER, textColor=AZUL)
sub = ParagraphStyle('s', fontName='Texto', fontSize=9.5, leading=12, alignment=TA_CENTER, textColor=colors.HexColor('#475569'))
secao = ParagraphStyle('se', fontName='Texto-B', fontSize=10.6, leading=14, textColor=AZUL, spaceBefore=5, spaceAfter=2)
campo = ParagraphStyle('c', fontName='Texto', fontSize=10.2, leading=20)

def p(t, e=texto):
    return Paragraph(t, e)

def linha(rotulo, largura=None):
    return p(f'{rotulo} ' + '_' * (largura or (95 - len(rotulo))), campo)

hist = []
cab = [p('TERMO DE AUTORIZAÇÃO PARA USO DO ROSTO NA CHAMADA ESCOLAR', titulo),
       p('CEITEC, Centro Educacional de Inovação e Tecnologia · Itapipoca/CE · Plataforma ItaGame (ITA Tecnologia Educacional)', sub)]
hist += cab + [Spacer(1, 8)]

rot = ParagraphStyle('r', fontName='Texto', fontSize=9.8, leading=12)
def ficha(linhas):
    # cada linha: [(rotulo, largura_cm), ...]; o espaço de escrever é a linha de baixo da célula vazia
    t = []
    for ln in linhas:
        dados, larg, estilo = [], [], []
        for i, (r, w) in enumerate(ln):
            dados += [p(r, rot), '']
            larg += [len(r) * 0.19 * cm + 0.2 * cm, w * cm]
        tb = Table([dados], colWidths=larg, rowHeights=[0.75 * cm], hAlign='LEFT')
        st = [('VALIGN', (0, 0), (-1, -1), 'BOTTOM'), ('LEFTPADDING', (0, 0), (-1, -1), 1), ('RIGHTPADDING', (0, 0), (-1, -1), 4)]
        for c in range(1, len(dados), 2):
            st.append(('LINEBELOW', (c, 0), (c, 0), 0.6, colors.black))
        tb.setStyle(TableStyle(st))
        t.append(tb)
    return t
hist += [p('1. Identificação', secao)] + ficha([
    [('Nome do(a) aluno(a):', 13.0)],
    [('Turma:', 5.5), ('Telefone de contato:', 6.0)],
    [('Nome do(a) responsável:', 12.4)],
    [('Parentesco com o aluno:', 5.0)],
])

hist += [p('2. O que é a Chamada por Rosto', secao),
         p('A escola passará a registrar a presença dos alunos com a câmera de um tablet ou computador da própria escola. '
           'O aluno fica alguns segundos na frente da câmera, pisca os olhos e o sistema confirma a presença. '
           'O professor confere a lista no fim e pode corrigir qualquer registro à mão. '
           'Esse registro é de uso interno da escola e não substitui o diário oficial.')]

hist += [p('3. O que é guardado e o que não é', secao),
         p('<b>A foto do aluno não é guardada.</b> No cadastro, o sistema transforma o rosto em uma sequência de números '
           '(um código que serve só para comparar rostos) e guarda apenas esse código, junto com o nome do aluno e o '
           'dia e a hora de cada presença. A comparação acontece no próprio aparelho da escola. '
           'Esses dados <b>não são vendidos nem repassados</b> a empresas ou outras pessoas e <b>não são usados</b> '
           'para propaganda nem para qualquer outra finalidade além da chamada.')]

hist += [p('4. Por que pedimos esta autorização', secao),
         p('Pela Lei Geral de Proteção de Dados (Lei nº 13.709/2018), o rosto é um dado biométrico, considerado dado '
           'pessoal sensível (art. 11). Quando se trata de criança ou adolescente, o uso depende do consentimento '
           'específico e em destaque de pelo menos um dos pais ou do responsável legal, sempre no melhor interesse '
           'do aluno (art. 14).')]

hist += [p('5. Seus direitos', secao),
         p('A autorização é <b>voluntária</b>. Quem não autorizar continua com a chamada normal, feita pelo professor, '
           'sem nenhum prejuízo para o aluno. O responsável pode, a qualquer momento e sem precisar explicar o motivo: '
           'retirar esta autorização; pedir para ver quais dados existem sobre o aluno; e pedir que o código do rosto '
           'seja apagado. Basta avisar o professor ou a secretaria da escola. O código é apagado também quando o aluno '
           'deixa a escola ou ao fim do ano letivo, o que acontecer primeiro, salvo nova autorização.')]

decl = [p('6. Declaração', secao),
        p('Declaro que li e entendi as informações acima e que sou pai, mãe ou responsável legal pelo(a) aluno(a) '
          'identificado(a) neste termo. Marque uma opção:'),
        Spacer(1, 4),
        p('(&nbsp;&nbsp;&nbsp;) <b>AUTORIZO</b> o uso do rosto do(a) aluno(a) na Chamada por Rosto, nas condições deste termo.', campo),
        p('(&nbsp;&nbsp;&nbsp;) <b>NÃO AUTORIZO.</b> O(a) aluno(a) continua com a chamada feita pelo professor.', campo),
        Spacer(1, 10),
        p('Itapipoca/CE, ______ de ____________________ de 20____.', campo),
        Spacer(1, 20),
        p('_____________________________________________', ParagraphStyle('a', parent=campo, alignment=TA_CENTER, leading=12)),
        p('Assinatura do(a) responsável', ParagraphStyle('a2', parent=sub, fontSize=9.5))]
hist.append(KeepTogether(decl))

def rodape(c, d):
    c.saveState()
    c.setFont('Texto', 7.5)
    c.setFillColor(colors.HexColor('#64748b'))
    c.drawCentredString(A4[0] / 2, 1.1 * cm, 'Guarde uma cópia deste termo. A escola arquiva a via assinada enquanto o código do rosto existir.')
    c.restoreState()

doc = SimpleDocTemplate(SAIDA, pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm, topMargin=1.5 * cm, bottomMargin=1.8 * cm,
                        title='Termo de autorização: Chamada por Rosto', author='CEITEC Itapipoca')
doc.build(hist, onFirstPage=rodape, onLaterPages=rodape)
print('PDF gerado em', SAIDA)
