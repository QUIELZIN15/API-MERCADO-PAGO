import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import { MercadoPagoConfig, Preference, Payment } from "mercadopago";

const app = express();

app.use(cors());
app.use(express.json());

// 🔥 COLOCA SEU TOKEN DO MERCADO PAGO
const client = new MercadoPagoConfig({
  accessToken: "APP_USR-2950256126318692-041714-741aa82c1e4ec73b11e62b4af3dc9be6-3343971904"
});

// 🔥 WEBHOOK DO DISCORD
const discordWebhook = "https://discordapp.com/api/webhooks/1476627441740026010/89XkUGyx4Tmevw51eTGAfwAzimASjpiHy3mkNgI01_L__uo-UNxAmh6TxRTjxAZvK_wL";

// ✅ ROTA PRA CRIAR PAGAMENTO
app.post("/criar-pagamento", async (req, res) => {
  try {
    const { valor, idJogador, produto } = req.body;

    const preference = new Preference(client);

    const pagamento = await preference.create({
      body: {
        items: [
          {
            title: produto,
            quantity: 1,
            currency_id: "BRL",
            unit_price: Number(valor)
          }
        ],
        metadata: {
          idJogador,
          produto
        }
      }
    });

    res.json({ link: pagamento.init_point });

  } catch (err) {
    console.log("ERRO PAGAMENTO:", err);
    res.status(500).json({ erro: "Erro ao criar pagamento" });
  }
});

// ✅ WEBHOOK (QUANDO PAGAR)
app.post("/webhook", async (req, res) => {
  try {
    const data = req.body;

    if (data.type === "payment") {

      const paymentId = data.data.id;

      const payment = new Payment(client);
      const pagamento = await payment.get({ id: paymentId });

      if (pagamento.status === "approved") {

        const idJogador = pagamento.metadata.idJogador;
        const produto = pagamento.metadata.produto;

        // 🔥 ENVIA PRO DISCORD
        await fetch(discordWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: `💰 PAGAMENTO APROVADO!\n🎮 ID: ${idJogador}\n📦 Produto: ${produto}`
          })
        });

        console.log("✅ Pagamento aprovado e enviado pro Discord");
      }
    }

    res.sendStatus(200);

  } catch (err) {
    console.log("ERRO WEBHOOK:", err);
    res.sendStatus(500);
  }
});

// 🔥 INICIA SERVIDOR
app.listen(3000, () => {
  console.log("🔥 Servidor rodando na porta 3000");
});