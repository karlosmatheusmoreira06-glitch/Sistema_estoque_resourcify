import PDFDocument from "pdfkit";
import { unidadeInteira } from "../util/unidade";

import { FinanceiroServico } from "./Financeiro.servico";
import { FinanceiroDao } from "../dao/Financeiro.dao";
import { ListaComprasDao } from "../dao/ListaCompras.dao";
import { ItensDao } from "../dao/Itens.dao";
import { ItensServico } from "./Itens.servico";
import { RelatoriosDao } from "../dao/Relatorios.dao";
import { RelatoriosServico } from "./Relatorios.servico";

const AZUL_ESCURO = "#111827"
const AZUL_LINK = "#1D4ED8"
const CINZA = "#6B7280"
const CINZA_CLARO = "#F3F4F6"
const CINZA_ESCURO = "#374151"
const LINHA = "#E5E7EB"
const VERMELHO = "#B91C1C"
const LARANJA = "#B45309"
const VERDE = "#047857"
const AZUL = "#1D4ED8"

const MARGEM = 40
const LARGURA_CONTEUDO = 760
const TOPO = 40
const LIMITE_INFERIOR = 560

type Coluna = {
    chave: string
    label: string
    x: number
    largura: number
    alinhamento?: "left" | "right" | "center"
    fonte?: number
    negrito?: boolean
    corFixa?: string
    linkChave?: string
    maxLinhas?: number
}

function formatarNumero(valor: number): string {
    return Number(valor || 0).toLocaleString("pt-BR", {
        maximumFractionDigits: 2
    })
}

function formatarQuantidade(valor: number, unidade?: string | null): string {
    if (unidadeInteira(unidade)) {
        return Math.round(Number(valor || 0)).toLocaleString("pt-BR")
    }
    return formatarNumero(valor)
}

function formatarMoeda(valor: number): string {
    return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    })
}

function formatarDataBR(data: string): string {
    if (!data) return "-"
    const [ano, mes, dia] = data.split("-")
    return `${dia}/${mes}/${ano}`
}

function formatarDataHora(valor: unknown): string {
    if (!valor) return "-"
    const data = new Date(String(valor))
    if (Number.isNaN(data.getTime())) return "-"
    return data.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
}

function textoSeguro(texto: unknown): string {
    return String(texto ?? "-")
}

function rotuloStatus(status: string): { texto: string; cor: string } {
    if (status === "repor_urgente") {
        return { texto: "Repor urgente", cor: VERMELHO }
    }
    if (status === "atencao") {
        return { texto: "Atenção", cor: LARANJA }
    }
    if (status === "sem_minimo") {
        return { texto: "Sem mínimo", cor: CINZA_ESCURO }
    }
    return { texto: "Cheio", cor: VERDE }
}

function limitarLinhas(
    doc: PDFKit.PDFDocument,
    texto: string,
    largura: number,
    maxLinhas: number,
    fonte: number,
    negrito = false
): string {
    doc.font(negrito ? "Helvetica-Bold" : "Helvetica").fontSize(fonte)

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

function desenharCabecalhoPagina(
    doc: PDFKit.PDFDocument,
    titulo: string,
    subtitulo?: string
): number {
    doc
        .font("Helvetica-Bold")
        .fontSize(20)
        .fillColor(AZUL_ESCURO)
        .text(titulo, MARGEM, TOPO, { width: LARGURA_CONTEUDO })

    let y = TOPO + 28

    if (subtitulo) {
        doc
            .font("Helvetica")
            .fontSize(9)
            .fillColor(CINZA)
            .text(subtitulo, MARGEM, y, { width: LARGURA_CONTEUDO })
        y += 18
    }

    return y
}

function novaPagina(doc: PDFKit.PDFDocument, continuacao: string): number {
    doc.addPage()
    doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .fillColor(AZUL_ESCURO)
        .text(`Relatório de Estoque - ${continuacao}`, MARGEM, TOPO, {
            width: LARGURA_CONTEUDO
        })
    doc
        .moveTo(MARGEM, TOPO + 20)
        .lineTo(MARGEM + LARGURA_CONTEUDO, TOPO + 20)
        .lineWidth(0.6)
        .strokeColor(LINHA)
        .stroke()
    return TOPO + 32
}

function desenharTituloSecao(
    doc: PDFKit.PDFDocument,
    titulo: string,
    estado: { y: number },
    descricao?: string
): void {
    estado.y += 14

    if (estado.y > LIMITE_INFERIOR - 40) {
        estado.y = novaPagina(doc, titulo)
    }

    doc
        .font("Helvetica-Bold")
        .fontSize(13)
        .fillColor(AZUL_ESCURO)
        .text(titulo, MARGEM, estado.y, { width: LARGURA_CONTEUDO })

    estado.y += 18

    if (descricao) {
        doc
            .font("Helvetica")
            .fontSize(8.5)
            .fillColor(CINZA)
            .text(descricao, MARGEM, estado.y, { width: LARGURA_CONTEUDO })
        estado.y += 14
    }
}

function desenharCards(
    doc: PDFKit.PDFDocument,
    cards: Array<{ label: string; valor: string; detalhe?: string }>,
    estado: { y: number },
    colunas = 3
): void {
    const gap = 10
    const larguraCard =
        (LARGURA_CONTEUDO - gap * (colunas - 1)) / colunas
    const alturaCard = 50

    for (let i = 0; i < cards.length; i += colunas) {
        const linha = cards.slice(i, i + colunas)

        if (estado.y + alturaCard > LIMITE_INFERIOR) {
            estado.y = novaPagina(doc, "Resumo")
        }

        linha.forEach((card, indice) => {
            const x = MARGEM + indice * (larguraCard + gap)

            doc
                .roundedRect(x, estado.y, larguraCard, alturaCard, 5)
                .fill(CINZA_CLARO)

            doc
                .font("Helvetica")
                .fontSize(8)
                .fillColor(CINZA)
                .text(card.label, x + 10, estado.y + 8, {
                    width: larguraCard - 20,
                    lineBreak: false
                })

            doc
                .font("Helvetica-Bold")
                .fontSize(13)
                .fillColor(AZUL_ESCURO)
                .text(card.valor, x + 10, estado.y + 21, {
                    width: larguraCard - 20,
                    lineBreak: false
                })

            if (card.detalhe) {
                doc
                    .font("Helvetica")
                    .fontSize(7.5)
                    .fillColor(CINZA)
                    .text(card.detalhe, x + 10, estado.y + 37, {
                        width: larguraCard - 20,
                        lineBreak: false
                    })
            }
        })

        estado.y += alturaCard + gap
    }
}

function escreverCelula(
    doc: PDFKit.PDFDocument,
    texto: string,
    coluna: Coluna,
    x: number,
    y: number,
    cor?: string,
    negrito?: boolean
): void {
    const fonte = coluna.fonte ?? 8
    doc
        .font(negrito || coluna.negrito ? "Helvetica-Bold" : "Helvetica")
        .fontSize(fonte)
        .fillColor(cor ?? coluna.corFixa ?? AZUL_ESCURO)

    doc.text(texto, x, y, {
        width: coluna.largura,
        align: coluna.alinhamento ?? "left",
        lineBreak: true
    })
}

function desenharCabecalhoTabela(
    doc: PDFKit.PDFDocument,
    colunas: Coluna[],
    estado: { y: number }
): void {
    const altura = 22

    doc
        .rect(MARGEM, estado.y, LARGURA_CONTEUDO, altura)
        .fill(CINZA_CLARO)

    for (const coluna of colunas) {
        escreverCelula(
            doc,
            coluna.label,
            { ...coluna, fonte: 7.5, alinhamento: "center" },
            coluna.x,
            estado.y + 7,
            CINZA_ESCURO,
            true
        )
    }

    estado.y += altura
}

type LinhaTabela = Record<string, string | undefined>

function desenharTabela(
    doc: PDFKit.PDFDocument,
    opcoes: {
        titulo: string
        descricao?: string
        colunas: Coluna[]
        linhas: LinhaTabela[]
        mensagemVazia?: string
        corLinha?: (linha: LinhaTabela) => string | undefined
    },
    estado: { y: number }
): void {
    desenharTituloSecao(doc, opcoes.titulo, estado, opcoes.descricao)

    if (opcoes.linhas.length === 0) {
        doc
            .roundedRect(MARGEM, estado.y, LARGURA_CONTEUDO, 34, 5)
            .fill(CINZA_CLARO)
        doc
            .font("Helvetica")
            .fontSize(9)
            .fillColor(CINZA)
            .text(
                opcoes.mensagemVazia ?? "Nenhum registro encontrado.",
                MARGEM + 12,
                estado.y + 12,
                { width: LARGURA_CONTEUDO - 24 }
            )
        estado.y += 44
        return
    }

    if (estado.y + 22 > LIMITE_INFERIOR) {
        estado.y = novaPagina(doc, opcoes.titulo)
    }

    desenharCabecalhoTabela(doc, opcoes.colunas, estado)

    for (let indice = 0; indice < opcoes.linhas.length; indice++) {
        const linha = opcoes.linhas[indice]

        // Calcula altura da linha com base no maior texto (até 2 linhas)
        let alturaConteudo = 10
        const valoresPreparados: Record<string, { texto: string; link?: string }> = {}

        for (const coluna of opcoes.colunas) {
            const bruto = textoSeguro(linha[coluna.chave])
            const fonte = coluna.fonte ?? 8
            const maxLinhas = coluna.maxLinhas ?? 1
            const texto = limitarLinhas(
                doc,
                bruto,
                coluna.largura,
                maxLinhas,
                fonte,
                coluna.negrito
            )

            doc.font("Helvetica").fontSize(fonte)
            const alturaTexto = doc.heightOfString(texto, {
                width: coluna.largura
            })
            alturaConteudo = Math.max(alturaConteudo, alturaTexto)

            valoresPreparados[coluna.chave] = {
                texto,
                link: coluna.linkChave
                    ? textoSeguro(linha[coluna.linkChave])
                    : undefined
            }
        }

        const alturaLinha = Math.max(20, alturaConteudo + 10)

        if (estado.y + alturaLinha > LIMITE_INFERIOR) {
            estado.y = novaPagina(doc, opcoes.titulo)
            desenharCabecalhoTabela(doc, opcoes.colunas, estado)
        }

        if (indice % 2 === 1) {
            doc
                .rect(MARGEM, estado.y, LARGURA_CONTEUDO, alturaLinha)
                .fill("#FAFAFA")
        }

        const corLinha = opcoes.corLinha?.(linha)

        for (const coluna of opcoes.colunas) {
            const preparado = valoresPreparados[coluna.chave]
            const link = preparado.link && preparado.link !== "-"
                ? preparado.link
                : undefined

            const x = coluna.x
            const align = "center"

            const fonte = coluna.fonte ?? 8
            doc
                .font(coluna.negrito ? "Helvetica-Bold" : "Helvetica")
                .fontSize(fonte)
                .fillColor(
                    link
                        ? AZUL_LINK
                        : coluna.chave === "alerta" && linha._cor
                            ? linha._cor
                            : corLinha ?? coluna.corFixa ?? AZUL_ESCURO
                )
                .text(preparado.texto, x, estado.y + 6, {
                    width: coluna.largura,
                    align,
                    lineBreak: true,
                    ...(link ? { link } : {})
                })
        }

        doc
            .moveTo(MARGEM, estado.y + alturaLinha)
            .lineTo(MARGEM + LARGURA_CONTEUDO, estado.y + alturaLinha)
            .lineWidth(0.4)
            .strokeColor(LINHA)
            .stroke()

        estado.y += alturaLinha
    }
}

function desenharRodape(doc: PDFKit.PDFDocument, pagina: number, total: number): void {
    const y = doc.page.height - 26

    doc
        .font("Helvetica")
        .fontSize(7.5)
        .fillColor(CINZA)
        .text(
            "Relatório gerado automaticamente pelo sistema de controle de estoque",
            MARGEM,
            y,
            { width: LARGURA_CONTEUDO / 2, lineBreak: false }
        )

    doc.text(`Página ${pagina} de ${total}`, MARGEM + LARGURA_CONTEUDO - 100, y, {
        width: 100,
        align: "right",
        lineBreak: false
    })
}

export async function gerarPdfRelatorio(
    data_inicio: string,
    data_fim: string
): Promise<Buffer> {
    const relatoriosServico = new RelatoriosServico(new RelatoriosDao())
    const itensServico = new ItensServico(new ItensDao())
    const financeiroServico = new FinanceiroServico(
        new FinanceiroDao(),
        new ListaComprasDao()
    )

    const [relatorio, itens, financeiro] = await Promise.all([
        relatoriosServico.gerar(data_inicio, data_fim),
        itensServico.listar(),
        financeiroServico.gerarResumo()
    ])

    const itensOrdenados = [...itens].sort((a, b) => {
        const ordem: Record<string, number> = {
            repor_urgente: 0,
            atencao: 1,
            sem_minimo: 2,
            cheio: 3
        }
        const diferenca = (ordem[a.status_estoque] ?? 9) - (ordem[b.status_estoque] ?? 9)
        if (diferenca !== 0) return diferenca
        return String(a.nome).localeCompare(String(b.nome), "pt-BR")
    })

    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: "A4",
            layout: "landscape",
            margins: { top: TOPO, bottom: 15, left: MARGEM, right: MARGEM },
            bufferPages: true,
            info: {
                Title: "Relatório de Estoque",
                Author: "Sistema de Controle de Estoque"
            }
        })

        const partes: Buffer[] = []
        doc.on("data", (parte: Buffer) => partes.push(parte))
        doc.on("end", () => resolve(Buffer.concat(partes)))
        doc.on("error", reject)

        const periodo = `${formatarDataBR(relatorio.periodo.data_inicio)} até ${formatarDataBR(relatorio.periodo.data_fim)} (${relatorio.periodo.dias} ${relatorio.periodo.dias === 1 ? "dia" : "dias"})`

        const estado = { y: TOPO }

        estado.y = desenharCabecalhoPagina(
            doc,
            "Relatório de Estoque",
            `Gerado em ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}  |  Período: ${periodo}`
        )

        desenharTituloSecao(doc, "Resumo do período", estado)
        desenharCards(
            doc,
            [
                {
                    label: "Entradas registradas",
                    valor: formatarNumero(relatorio.resumo.total_entradas),
                    detalhe: `Quantidade: ${formatarNumero(relatorio.resumo.quantidade_entradas)}`
                },
                {
                    label: "Saídas registradas",
                    valor: formatarNumero(relatorio.resumo.total_saidas),
                    detalhe: `Quantidade: ${formatarNumero(relatorio.resumo.quantidade_saidas)}`
                },
                {
                    label: "Saldo do período",
                    valor: `${relatorio.resumo.saldo_quantidade > 0 ? "+" : ""}${formatarNumero(relatorio.resumo.saldo_quantidade)}`,
                    detalhe: "Entradas menos saídas (quantidade)"
                },
                {
                    label: "Itens movimentados",
                    valor: formatarNumero(relatorio.resumo.itens_movimentados),
                    detalhe: "Itens distintos no período"
                },
                {
                    label: "Valor das entradas",
                    valor: formatarMoeda(relatorio.resumo.valor_entradas),
                    detalhe: "Quantidade x preço unitário"
                },
                {
                    label: "Valor das saídas",
                    valor: formatarMoeda(relatorio.resumo.valor_saidas),
                    detalhe: "Quantidade x preço unitário"
                }
            ],
            estado
        )

        desenharTituloSecao(doc, "Resumo financeiro", estado)
        desenharCards(
            doc,
            [
                {
                    label: "Valor total em estoque",
                    valor: formatarMoeda(financeiro.estoque.valor_total_estoque),
                    detalhe: `${formatarNumero(financeiro.estoque.total_itens)} itens cadastrados`
                },
                {
                    label: "Quantidade em estoque",
                    valor: formatarNumero(financeiro.estoque.quantidade_total_estoque),
                    detalhe: "Soma das quantidades atuais"
                },
                {
                    label: "Saldo financeiro",
                    valor: formatarMoeda(financeiro.movimentacoes.saldo_valor),
                    detalhe: "Entradas menos saídas (R$)"
                },
                {
                    label: "Entradas financeiras",
                    valor: formatarMoeda(financeiro.movimentacoes.valor_entradas),
                    detalhe: `${formatarNumero(financeiro.movimentacoes.total_entradas)} entradas`
                },
                {
                    label: "Saídas financeiras",
                    valor: formatarMoeda(financeiro.movimentacoes.valor_saidas),
                    detalhe: `${formatarNumero(financeiro.movimentacoes.total_saidas)} saídas`
                },
                {
                    label: "Listas enviadas ao financeiro",
                    valor: formatarNumero(financeiro.listas_compras.total_enviadas_financeiro),
                    detalhe: `${formatarNumero(financeiro.listas_compras.total_salvas)} listas salvas`
                }
            ],
            estado
        )

        // Tabela: movimentações por dia (somente dias com movimento)
        const diasComMovimento = relatorio.movimentacoes_por_dia.filter(
            (dia) =>
                dia.entradas > 0 ||
                dia.saidas > 0 ||
                dia.quantidade_entradas > 0 ||
                dia.quantidade_saidas > 0
        )

        const colunasDias: Coluna[] = [
            { chave: "data", label: "Data", x: MARGEM, largura: 80 },
            { chave: "entradas", label: "Entradas", x: 130, largura: 70, alinhamento: "right" },
            { chave: "saidas", label: "Saídas", x: 210, largura: 70, alinhamento: "right" },
            { chave: "qtd_entradas", label: "Qtd. entradas", x: 290, largura: 95, alinhamento: "right" },
            { chave: "qtd_saidas", label: "Qtd. saídas", x: 395, largura: 95, alinhamento: "right" },
            { chave: "valor_entradas", label: "Valor entradas", x: 500, largura: 120, alinhamento: "right" },
            { chave: "valor_saidas", label: "Valor saídas", x: 630, largura: 120, alinhamento: "right" }
        ]

        desenharTabela(
            doc,
            {
                titulo: "Movimentações por dia",
                descricao: "Dias com entradas ou saídas registradas no período",
                colunas: colunasDias,
                linhas: diasComMovimento.map((dia) => ({
                    data: formatarDataBR(dia.data),
                    entradas: formatarNumero(dia.entradas),
                    saidas: formatarNumero(dia.saidas),
                    qtd_entradas: formatarNumero(dia.quantidade_entradas),
                    qtd_saidas: formatarNumero(dia.quantidade_saidas),
                    valor_entradas: formatarMoeda(dia.valor_entradas),
                    valor_saidas: formatarMoeda(dia.valor_saidas)
                })),
                mensagemVazia: "Nenhuma movimentação registrada no período."
            },
            estado
        )

        // Tabela: itens mais movimentados
        const colunasMaisMovimentados: Coluna[] = [
            { chave: "nome", label: "Item", x: MARGEM, largura: 340, maxLinhas: 2 },
            { chave: "unidade", label: "Unidade", x: 390, largura: 90 },
            { chave: "entradas", label: "Entradas", x: 490, largura: 70, alinhamento: "right" },
            { chave: "saidas", label: "Saídas", x: 570, largura: 70, alinhamento: "right" },
            { chave: "qtd_entradas", label: "Qtd. entrada", x: 650, largura: 95, alinhamento: "right" },
            { chave: "qtd_saidas", label: "Qtd. saída", x: 745, largura: 55, alinhamento: "right" }
        ]

        desenharTabela(
            doc,
            {
                titulo: "Itens mais movimentados",
                descricao: "Ordenados pelo número de movimentações no período",
                colunas: colunasMaisMovimentados,
                linhas: relatorio.itens_mais_movimentados.map((item) => ({
                    nome: item.nome,
                    unidade: item.unidade_medida,
                    entradas: formatarNumero(item.entradas),
                    saidas: formatarNumero(item.saidas),
                    qtd_entradas: formatarQuantidade(item.quantidade_entradas, item.unidade_medida),
                    qtd_saidas: formatarQuantidade(item.quantidade_saidas, item.unidade_medida)
                })),
                mensagemVazia: "Nenhum item movimentado no período."
            },
            estado
        )

        // Tabela: todos os produtos
        const colunasProdutos: Coluna[] = [
            { chave: "nome", label: "Item", x: MARGEM, largura: 150, maxLinhas: 2 },
            { chave: "referencia", label: "Referência", x: 198, largura: 190, fonte: 7.2, maxLinhas: 2, linkChave: "link" },
            { chave: "quantidade", label: "Qtd. atual", x: 396, largura: 68, alinhamento: "right" },
            { chave: "estoque_minimo", label: "Est. mínimo", x: 472, largura: 68, alinhamento: "right" },
            { chave: "unidade", label: "Unidade", x: 548, largura: 60, fonte: 7.2 },
            { chave: "alerta", label: "Alerta", x: 616, largura: 75, fonte: 7.5, negrito: true },
            { chave: "preco", label: "Valor unit.", x: 699, largura: 56, alinhamento: "right", fonte: 7.2 },
            { chave: "valor_total", label: "Valor total", x: 759, largura: 41, alinhamento: "right", fonte: 7.2 }
        ]

        const linhasProdutos: LinhaTabela[] = itensOrdenados.map((item: any) => {
            const status = rotuloStatus(String(item.status_estoque))
            const quantidade = Number(item.quantidade || 0)
            const preco = Number(item.preco_unitario || 0)

            return {
                nome: textoSeguro(item.nome),
                referencia: item.link_referencia
                    ? textoSeguro(item.link_referencia)
                    : "-",
                link: item.link_referencia
                    ? String(item.link_referencia)
                    : undefined,
                quantidade: formatarQuantidade(quantidade, item.unidade_medida),
                estoque_minimo: formatarQuantidade(
                    Number(item.estoque_minimo || 0),
                    item.unidade_medida
                ),
                unidade: textoSeguro(item.unidade_medida),
                alerta: status.texto,
                preco: formatarMoeda(preco),
                valor_total: formatarMoeda(quantidade * preco),
                _cor: status.cor
            }
        })

        desenharTabela(
            doc,
            {
                titulo: `Todos os produtos (${itens.length})`,
                descricao:
                    "Quantidades atuais, estoque mínimo, alertas, referências e valores. Ordenados por urgência de reposição.",
                colunas: colunasProdutos,
                linhas: linhasProdutos,
                mensagemVazia: "Nenhum produto cadastrado.",
                corLinha: (linha) => undefined
            },
            estado
        )

        // Tabela: listas enviadas ao financeiro
        const colunasListas: Coluna[] = [
            { chave: "id", label: "Lista", x: MARGEM, largura: 60 },
            { chave: "itens", label: "Itens", x: 128, largura: 50, alinhamento: "right" },
            { chave: "usuario", label: "Salva por", x: 190, largura: 150 },
            { chave: "criacao", label: "Data da lista", x: 350, largura: 160 },
            { chave: "envio", label: "Enviada em", x: 520, largura: 170 }
        ]

        desenharTabela(
            doc,
            {
                titulo: "Listas de compras enviadas ao financeiro",
                descricao: "Listas salvas e marcadas como enviadas ao financeiro",
                colunas: colunasListas,
                linhas: financeiro.listas_compras.enviadas_ao_financeiro.map((lista) => ({
                    id: `#${lista.id}`,
                    itens: formatarNumero(lista.total_itens),
                    usuario: lista.usuario_nome || "-",
                    criacao: formatarDataHora(lista.data_criacao),
                    envio: formatarDataHora(lista.data_envio_financeiro)
                })),
                mensagemVazia: "Nenhuma lista enviada ao financeiro ainda."
            },
            estado
        )

        // Rodapé com numeração em todas as páginas
        const paginas = doc.bufferedPageRange()
        for (let p = paginas.start; p < paginas.start + paginas.count; p++) {
            doc.switchToPage(p)
            desenharRodape(doc, p + 1, paginas.count)
        }

        doc.end()
    })
}
