import { Request, Response } from "express";
import { ItensDao } from "../dao/Itens.dao";
import { ListaComprasDao, StatusLista } from "../dao/ListaCompras.dao";
import { ItensServico } from "../servico/Itens.servico";
import { ListaComprasServico } from "../servico/ListaCompras.servico";
import { gerarPdfListaCompras } from "../servico/ListaComprasPdf.servico";
import { ErroRegra } from "../util/ErroRegra";

const STATUS_VALIDOS: StatusLista[] = ["SALVA", "ENVIADA_AO_FINANCEIRO"];

export class ListaComprasControle {
    private listaComprasServico: ListaComprasServico

    constructor() {
        const listaComprasDao = new ListaComprasDao()
        const itensDao = new ItensDao()
        const itensServico = new ItensServico(itensDao)
        this.listaComprasServico = new ListaComprasServico(listaComprasDao, itensServico)
    }

    private lerId(req: Request): number | null {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return null
        }
        return id
    }

    private lerQuantidades(req: Request): Map<number, number> | { erro: string } {
        const itensRecebidos = req.body?.itens

        if (!Array.isArray(itensRecebidos) || itensRecebidos.length === 0) {
            return { erro: "Informe os itens e as quantidades de compra" }
        }

        const quantidades = new Map<number, number>()

        for (const entrada of itensRecebidos) {
            const id = Number(entrada?.id)
            const quantidade = Number(entrada?.quantidade_compra)

            if (
                !Number.isInteger(id) ||
                id <= 0 ||
                !Number.isFinite(quantidade) ||
                quantidade < 0
            ) {
                return { erro: "Item ou quantidade de compra inválidos" }
            }

            quantidades.set(id, quantidade)
        }

        return quantidades
    }

    private formatarData(valor: string | Date | undefined | null): string | undefined {
        if (!valor) {
            return undefined
        }
        const data = new Date(valor)
        if (Number.isNaN(data.getTime())) {
            return undefined
        }
        return data.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
    }

    private enviarPdf(res: Response, pdf: Buffer) {
        res.setHeader("Content-Type", "application/pdf")
        res.setHeader("Content-Disposition", 'attachment; filename="lista-de-compras.pdf"')
        res.setHeader("Content-Length", String(pdf.length))
        return res.status(200).send(pdf)
    }

    public async salvar(req: Request, res: Response) {
        try {
            const resultado = this.lerQuantidades(req)

            if ("erro" in resultado) {
                return res.status(400).json({ mensagem: resultado.erro })
            }

            const idUsuario = Number((req as any).usuario?.id)
            const usuarioId = Number.isInteger(idUsuario) && idUsuario > 0 ? idUsuario : null

            const lista = await this.listaComprasServico.salvar(resultado, usuarioId)

            return res.status(201).json(lista)
        }
        catch (error) {
            if (error instanceof ErroRegra) {
                return res.status(400).json({ mensagem: error.message })
            }
            console.log("Erro ao salvar lista de compras:", error)
            return res.status(500).json({ mensagem: "Erro ao salvar lista de compras" })
        }
    }

    public async listar(req: Request, res: Response) {
        try {
            const listas = await this.listaComprasServico.listar()
            return res.status(200).json(listas)
        }
        catch (error) {
            console.log("Erro ao listar listas de compras:", error)
            return res.status(500).json({ mensagem: "Erro ao listar listas de compras" })
        }
    }

    public async buscarPorId(req: Request, res: Response) {
        try {
            const id = this.lerId(req)
            if (id === null) {
                return res.status(400).json({ mensagem: "Id da lista inválido" })
            }

            const lista = await this.listaComprasServico.buscarPorId(id)
            if (!lista) {
                return res.status(404).json({ mensagem: "Lista de compras não encontrada" })
            }

            return res.status(200).json(lista)
        }
        catch (error) {
            console.log("Erro ao buscar lista de compras:", error)
            return res.status(500).json({ mensagem: "Erro ao buscar lista de compras" })
        }
    }

    public async gerarPdf(req: Request, res: Response) {
        try {
            const id = this.lerId(req)
            if (id === null) {
                return res.status(400).json({ mensagem: "Id da lista inválido" })
            }

            const lista = await this.listaComprasServico.buscarPorId(id)
            if (!lista) {
                return res.status(404).json({ mensagem: "Lista de compras não encontrada" })
            }

            const itens = lista.itens.map((item) => ({
                id: item.item_id ?? undefined,
                nome: item.nome,
                unidade_medida: item.unidade_medida,
                quantidade: item.quantidade,
                estoque_minimo: item.estoque_minimo,
                quantidade_compra: item.quantidade_compra,
                status_estoque: item.status_estoque,
                link_referencia: item.link_referencia
            }))

            const pdf = await gerarPdfListaCompras({
                total_itens: itens.length,
                itens,
                data_geracao: this.formatarData(lista.data_criacao)
            })

            return this.enviarPdf(res, pdf)
        }
        catch (error) {
            console.log("Erro ao gerar PDF da lista salva:", error)
            return res.status(500).json({ mensagem: "Erro ao gerar PDF da lista de compras" })
        }
    }

    public async atualizarStatus(req: Request, res: Response) {
        try {
            const id = this.lerId(req)
            if (id === null) {
                return res.status(400).json({ mensagem: "Id da lista inválido" })
            }

            const status = req.body?.status as StatusLista
            if (!STATUS_VALIDOS.includes(status)) {
                return res.status(400).json({
                    mensagem: "Status inválido. Use SALVA ou ENVIADA_AO_FINANCEIRO"
                })
            }

            const existente = await this.listaComprasServico.buscarPorId(id)
            if (!existente) {
                return res.status(404).json({ mensagem: "Lista de compras não encontrada" })
            }

            await this.listaComprasServico.atualizarStatus(id, status)
            const atualizada = await this.listaComprasServico.buscarPorId(id)

            return res.status(200).json(atualizada)
        }
        catch (error) {
            console.log("Erro ao atualizar status da lista:", error)
            return res.status(500).json({ mensagem: "Erro ao atualizar status da lista de compras" })
        }
    }
}
