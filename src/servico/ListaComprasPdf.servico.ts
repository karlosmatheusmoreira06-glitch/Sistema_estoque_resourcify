import PDFDocument from "pdfkit";
import { unidadeInteira } from "../util/unidade";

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
// A4 em paisagem: 841.89 - 50 - 50 = 741.89
const LARGURA_CONTEUDO = 741

const COLUNAS = {
    item: { x: MARGEM, largura: 150, alinhamento: "center" as const },
    referencia: { x: 211, largura: 250, alinhamento: "center" as const },
    atual: { x: 472, largura: 65, alinhamento: "center" as const },
    alerta: { x: 548, largura: 85, alinhamento: "center" as const },
    comprar: { x: 644, largura: 65, alinhamento: "center" as const },
    unidade: { x: 720, largura: 71, alinhamento: "center" as const }
}

type Coluna = { x: number; largura: number; alinhamento: "left" | "right" | "center" }

function formatarNumero(valor: number): string {
    return Number(valor || 0).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })
}

function formatarQuantidade(valor: number, unidade?: string | null): string {
    if (unidadeInteira(unidade)) {
        return Math.round(Number(valor || 0)).toLocaleString("pt-BR")
    }
    return formatarNumero(valor)
}

function textoSeguro(texto: unknown): string {
    return String(texto ?? "-")
}

function limitarLinhas(
    doc: PDFKit.PDFDocument,
    texto: string,
    largura: number,
    maxLinhas: number,
    fonte = 8.5
): string {
    doc.font("Helvetica").fontSize(fonte)

    const alturaMaxima = maxLinhas * fonte * 1.25
    if (doc.heightOfString(texto, { width: largura }) <= alturaMaxima) {
        return texto
    }

    let reduzido = texto
    while (reduzido.length > 1) {
        reduzido = reduzido.slice(0, -1)
        const tentativa = `${reduzido}...`
        if (doc.heightOfString(tentativa, { width: largura }) <= alturaMaxima) {
            return tentativa
        }
    }

    return "..."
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

function escreverLinhaUnica(
    doc: PDFKit.PDFDocument,
    texto: string,
    coluna: Coluna,
    y: number,
    opcoes?: { cor?: string; negrito?: boolean; fonte?: number }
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

    doc.text(texto, x, y, { lineBreak: false })
}

function escreverEmBloco(
    doc: PDFKit.PDFDocument,
    texto: string,
    coluna: Coluna,
    y: number,
    opcoes?: { cor?: string; fonte?: number; link?: string }
): void {
    const tamanho = opcoes?.fonte ?? 8.5
    doc
        .font("Helvetica")
        .fontSize(tamanho)
        .fillColor(opcoes?.cor ?? AZUL_ESCURO)
        .text(texto, coluna.x, y, {
            width: coluna.largura,
            align: coluna.alinhamento,
            lineGap: 0,
            ...(opcoes?.link ? { link: opcoes.link } : {})
        })
}

function desenharCabecalhoTabela(doc: PDFKit.PDFDocument, y: number): number {
    const altura = 28

    doc
        .rect(MARGEM, y, LARGURA_CONTEUDO, altura)
        .fill(CINZA_CLARO)

    const yTexto = y + 10

    const cabecalhos: Array<[string, Coluna]> = [
        ["Item", COLUNAS.item],
        ["Referência", COLUNAS.referencia],
        ["Estoque atual", COLUNAS.atual],
        ["Alerta", COLUNAS.alerta],
        ["Comprar", COLUNAS.comprar],
        ["Un.", COLUNAS.unidade]
    ]

    for (const [texto, coluna] of cabecalhos) {
        escreverLinhaUnica(doc, texto, coluna, yTexto, {
            negrito: true,
            fonte: 8
        })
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
            layout: "landscape",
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

        const dataGeracao = lista.data_geracao ?? new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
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
            const status = rotuloStatus(item.status_estoque)
            const link = item.link_referencia ? textoSeguro(item.link_referencia) : ""

            const nomePreparado = limitarLinhas(
                doc,
                textoSeguro(item.nome),
                COLUNAS.item.largura - 4,
                2,
                8.5
            )
            const referenciaPreparada = link
                ? limitarLinhas(
                    doc,
                    link,
                    COLUNAS.referencia.largura - 4,
                    2,
                    7.5
                )
                : "-"

            doc.font("Helvetica").fontSize(8.5)
            const alturaNome = doc.heightOfString(nomePreparado, {
                width: COLUNAS.item.largura - 4
            })
            doc.font("Helvetica").fontSize(7.5)
            const alturaReferencia = doc.heightOfString(referenciaPreparada, {
                width: COLUNAS.referencia.largura - 4
            })

            const alturaConteudo = Math.max(alturaNome, alturaReferencia, 12)
            const alturaLinha = Math.max(28, alturaConteudo + 16)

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

            const yTexto = y + 8

            escreverEmBloco(doc, nomePreparado, COLUNAS.item, yTexto, {
                fonte: 8.5
            })

            escreverEmBloco(doc, referenciaPreparada, COLUNAS.referencia, yTexto, {
                fonte: 7.5,
                cor: link ? AZUL_LINK : CINZA,
                link: link || undefined
            })

            escreverLinhaUnica(
                doc,
                formatarQuantidade(item.quantidade, item.unidade_medida),
                COLUNAS.atual,
                yTexto,
                { fonte: 8.5 }
            )

            escreverLinhaUnica(
                doc,
                status.texto,
                COLUNAS.alerta,
                yTexto,
                { cor: status.cor, fonte: 8 }
            )

            escreverLinhaUnica(
                doc,
                formatarQuantidade(item.quantidade_compra, item.unidade_medida),
                COLUNAS.comprar,
                yTexto,
                { negrito: true, fonte: 8.5 }
            )

            escreverLinhaUnica(
                doc,
                limitarLinhas(doc, textoSeguro(item.unidade_medida), COLUNAS.unidade.largura - 2, 1, 8),
                COLUNAS.unidade,
                yTexto,
                { fonte: 8, cor: CINZA }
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
