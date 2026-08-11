import cors from "cors";
import express from "express";
import {
  getPolicy,
  getRecord,
  listPolicies,
  listRecords,
  proveCompliance,
  publishRecord,
  verify,
  type PrivateInput,
} from "@warrant/sdk";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/policies", (_req, res) => {
  res.json({ policies: listPolicies() });
});

app.get("/api/policies/:policyId", (req, res) => {
  const policy = getPolicy(req.params.policyId);
  if (!policy) return res.status(404).json({ error: "policy not found" });
  res.json({ policy });
});

app.get("/api/records/:recordId", (req, res) => {
  const record = getRecord(req.params.recordId);
  if (!record) return res.status(404).json({ error: "record not found" });
  res.json({ record });
});

app.get("/api/records", (_req, res) => {
  res.json({ records: listRecords() });
});

// Private data (income / category / factors) reaches this handler only —
// never a remote server, never the chain, never logged.
app.post("/api/prove", async (req, res) => {
  const { policyId, privateInput, declaredOutput } = req.body as {
    policyId: string;
    privateInput: PrivateInput;
    declaredOutput?: boolean | number;
  };
  try {
    const proof = await proveCompliance(policyId, privateInput, declaredOutput);
    res.json({ proof });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.post("/api/publish", (req, res) => {
  const { policyId, proof } = req.body as { policyId: string; proof: Parameters<typeof publishRecord>[1] };
  try {
    const record = publishRecord(policyId, proof);
    res.json({ record });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.get("/api/verify/:recordId", (req, res) => {
  try {
    const result = verify(req.params.recordId);
    res.json(result);
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

const PORT = process.env.PORT ? Number(process.env.PORT) : 4101;
app.listen(PORT, () => {
  console.log(`prover-service listening on http://localhost:${PORT}`);
});
