import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { FinanceiroControle } from "../controle/Financeiro.controle";

const financeiroRoutes = Router()
const financeiroControle = new FinanceiroControle()

financeiroRoutes
.route("/")
.get(
    authMiddleware,
    async (req, res) => financeiroControle.resumo(req, res)
)

export default financeiroRoutes
