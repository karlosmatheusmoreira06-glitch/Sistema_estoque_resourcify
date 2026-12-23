import PDFDocument from "pdfkit";

export type ItemListaComprasPdf = {
    id?: number
    nome: string
    unidade_medida: string
    quantidade: number
    estoque_minimo: number
    quantidade_compra: number
    status_estoque: string
    percentual_estoque?: number
    link_referencia?: string | null
}

export type ListaComprasPdf = {
    total_itens: number
    itens: ItemListaComprasPdf[]
    data_geracao?: string
}

const AZUL_ESCURO = "#111827"
const AZUL_LINK = "#1D4ED8"
const CINZA = "#6B7280"
const CINZA_CLARO = "#F3F4F6"
const LINHA = "#E5E7EB"
const VERMELHO = "#B91C1C"
const LARANJA = "#B45309"
const VERDE = "#047857"

const MARGEM = 50
const LARGURA_CONTEUDO = 495

const COLUNAS = {
    item: { x: MARGEM, largura: 115, alinhamento: "left" as const },
    referencia: { x: 165, largura: 165, alinhamento: "left" as const },
    atual: { x: 330, largura: 65, alinhamento: "right" as const },
    alerta: { x: 395, largura: 60, alinhamento: "left" as const },
    comprar: { x: 455, largura: 90, alinhamento: "right" as const }
}

type Coluna = { x: number; largura: number; alinhamento: "left" | "right" | "center" }

function formatarNumero(valor: number): string {
    return Number(valor || 0).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })
}

function textoSeguro(texto: unknown): string {
    return String(texto ?? "-")
}

function limitarTexto(doc: PDFKit.PDFDocument, texto: string, largura: number): string {
    if (doc.widthOfString(texto) <= largura) {
        return texto
    }

    let reduzido = texto
    while (reduzido.length > 1 && doc.widthOfString(`${reduzido}...`) > largura) {
        reduzido = reduzido.slice(0, -1)
    }
    return `${reduzido}...`
}

function rotuloStatus(status: string): { texto: string; cor: string } {
    if (status === "repor_urgente") {
        return { texto: "Repor urgente", cor: VERMELHO }
    }
    if (status === "atencao") {
        return { texto: "Atenção", cor: LARANJA }
    }
    return { texto: "OK", cor: VERDE }
}

function escreverNaColuna(
    doc: PDFKit.PDFDocument,
    texto: string,
    coluna: Coluna,
    y: number,
    opcoes?: { cor?: string; negrito?: boolean; fonte?: number; link?: string }
): void {
    const tamanho = opcoes?.fonte ?? 8.5
    doc
        .font(opcoes?.negrito ? "Helvetica-Bold" : "Helvetica")
        .fontSize(tamanho)
        .fillColor(opcoes?.cor ?? AZUL_ESCURO)

    const larguraTexto = Math.min(coluna.largura, doc.widthOfString(texto))
    let x = coluna.x

    if (coluna.alinhamento === "right") {
        x = coluna.x + coluna.largura - larguraTexto
    } else if (coluna.alinhamento === "center") {
        x = coluna.x + (coluna.largura - larguraTexto) / 2
    }

    doc.text(texto, x, y, {
        lineBreak: false,
        width: coluna.largura,
        ...(opcoes?.link ? { link: opcoes.link, underline: true } : {})
    })
}

function desenharCabecalhoTabela(doc: PDFKit.PDFDocument, y: number): number {
    const altura = 24

    doc
        .rect(MARGEM, y, LARGURA_CONTEUDO, altura)
        .fill(CINZA_CLARO)

    const yTexto = y + 8

    const cabecalhos: Array<[string, Coluna]> = [
        ["Item", COLUNAS.item],
        ["Referência", COLUNAS.referencia],
        ["Estoque atual", COLUNAS.atual],
        ["Alerta", COLUNAS.alerta],
        ["Comprar", COLUNAS.comprar]
    ]

    for (const [texto, coluna] of cabecalhos) {
        escreverNaColuna(doc, texto, coluna, yTexto, { negrito: true, fonte: 8 })
    }

    return y + altura
}

function desenharRodape(doc: PDFKit.PDFDocument): void {
    const y = doc.page.height - 40
    const rodape = "Lista de compras gerada automaticamente pelo sistema de controle de estoque"
    doc
        .font("Helvetica")
        .fontSize(7.5)
        .fillColor(CINZA)
        .text(rodape, MARGEM, y, {
            width: LARGURA_CONTEUDO,
            align: "center",
            lineBreak: false
        })
}

export function gerarPdfListaCompras(lista: ListaComprasPdf): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: "A4",
            margins: { top: MARGEM, bottom: 25, left: MARGEM, right: MARGEM },
            bufferPages: true,
            info: {
                Title: "Lista de Compras",
                Author: "Sistema de Controle de Estoque"
            }
        })

        const partes: Buffer[] = []
        doc.on("data", (parte: Buffer) => partes.push(parte))
        doc.on("end", () => resolve(Buffer.concat(partes)))
        doc.on("error", reject)

        // Cabeçalho da página
        doc
            .font("Helvetica-Bold")
            .fontSize(20)
            .fillColor(AZUL_ESCURO)
            .text("Lista de Compras", MARGEM, MARGEM)

        const dataGeracao = lista.data_geracao ?? new Date().toLocaleString("pt-BR")
        doc
            .font("Helvetica")
            .fontSize(9)
            .fillColor(CINZA)
            .text(`Gerada em ${dataGeracao}`, MARGEM, MARGEM + 28)

        let y = MARGEM + 58

        // Resumo
        doc
            .roundedRect(MARGEM, y, LARGURA_CONTEUDO, 46, 6)
            .fill(CINZA_CLARO)

        const resumoY = y + 11
        doc
            .font("Helvetica")
            .fontSize(9)
            .fillColor(CINZA)
            .text("Itens para comprar", MARGEM + 14, resumoY, { lineBreak: false })
        doc
            .font("Helvetica-Bold")
            .fontSize(13)
            .fillColor(AZUL_ESCURO)
            .text(String(lista.total_itens ?? lista.itens.length), MARGEM + 14, resumoY + 13, { lineBreak: false })

        y += 66

        if (!lista.itens || lista.itens.length === 0) {
            doc
                .font("Helvetica")
                .fontSize(11)
                .fillColor(CINZA)
                .text("Nenhum item precisa de reposição no momento.", MARGEM, y)

            doc.end()
            return
        }

        y = desenharCabecalhoTabela(doc, y)

        const limiteInferior = doc.page.height - 60

        for (let i = 0; i < lista.itens.length; i++) {
            const item = lista.itens[i]
            const alturaLinha = 24

            if (y + alturaLinha > limiteInferior) {
                desenharRodape(doc)
                doc.addPage()
                y = MARGEM
                y = desenharCabecalhoTabela(doc, y)
            }

            if (i % 2 === 1) {
                doc
                    .rect(MARGEM, y, LARGURA_CONTEUDO, alturaLinha)
                    .fill("#FAFAFA")
            }

            const yTexto = y + 7
            const status = rotuloStatus(item.status_estoque)
            const nomeLimitado = limitarTexto(doc, textoSeguro(item.nome), COLUNAS.item.largura - 4)
            const link = item.link_referencia ? textoSeguro(item.link_referencia) : ""
            const referencia = link
                ? limitarTexto(doc, link, COLUNAS.referencia.largura - 4)
                : "-"

            escreverNaColuna(doc, nomeLimitado, COLUNAS.item, yTexto)
            escreverNaColuna(doc, referencia, COLUNAS.referencia, yTexto, {
                fonte: 7.5,
                cor: link ? AZUL_LINK : CINZA,
                link: link || undefined
            })
            escreverNaColuna(
                doc,
                `${formatarNumero(item.quantidade)} ${item.unidade_medida}`,
                COLUNAS.atual,
                yTexto
            )
            escreverNaColuna(
                doc,
                limitarTexto(doc, status.texto, COLUNAS.alerta.largura - 2),
                COLUNAS.alerta,
                yTexto,
                { cor: status.cor, fonte: 8 }
            )
            escreverNaColuna(
                doc,
                `${formatarNumero(item.quantidade_compra)} ${item.unidade_medida}`,
                COLUNAS.comprar,
                yTexto,
                { negrito: true }
            )

            doc
                .moveTo(MARGEM, y + alturaLinha)
                .lineTo(MARGEM + LARGURA_CONTEUDO, y + alturaLinha)
                .lineWidth(0.5)
                .strokeColor(LINHA)
                .stroke()

            y += alturaLinha
        }

        // Rodapé em todas as páginas
        const paginas = doc.bufferedPageRange()
        for (let p = paginas.start; p < paginas.start + paginas.count; p++) {
            doc.switchToPage(p)
            desenharRodape(doc)
        }

        doc.end()
    })
}
