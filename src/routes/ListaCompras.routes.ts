import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { ListaComprasControle } from "../controle/ListaCompras.controle";

const listaComprasRouter = Router()
const listaComprasControle = new ListaComprasControle()

listaComprasRouter
.route("/")
.get(
    authMiddleware,
    async (req, res) => listaComprasControle.listar(req, res)
)
.post(
    authMiddleware,
    async (req, res) => listaComprasControle.salvar(req, res)
)

listaComprasRouter
.route("/:id/pdf")
.get(
    authMiddleware,
    async (req, res) => listaComprasControle.gerarPdf(req, res)
)

listaComprasRouter
.route("/:id/status")
.patch(
    authMiddleware,
    async (req, res) => listaComprasControle.atualizarStatus(req, res)
)

listaComprasRouter
.route("/:id")
.get(
    authMiddleware,
    async (req, res) => listaComprasControle.buscarPorId(req, res)
)

export default listaComprasRouter
