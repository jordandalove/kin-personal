import "dotenv/config";
import express from "express";
import cors from "cors";
import { requireApiKey } from "./auth.js";
import { plaidRouter } from "./routes/plaid.js";
import { billsRouter } from "./routes/bills.js";
import { summaryRouter } from "./routes/summary.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use(requireApiKey);
app.use("/plaid", plaidRouter);
app.use("/bills", billsRouter);
app.use("/summary", summaryRouter);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`billtracker backend listening on :${port}`));
