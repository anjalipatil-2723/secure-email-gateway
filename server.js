const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const { authenticate } = require("mailauth");

const app = express();
const PORT = process.env.PORT || 5000;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024 }
});

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/style.css", (_req, res) => {
  res.sendFile(path.join(__dirname, "style.css"));
});

app.get("/script.js", (_req, res) => {
  res.sendFile(path.join(__dirname, "script.js"));
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "Secure Email Authentication Gateway" });
});

function getStatus(value) {
  if (value === false || value == null) return "none";
  if (Array.isArray(value)) {
    const statuses = value.map(getStatus);
    if (statuses.includes("pass")) return "pass";
    if (statuses.includes("fail")) return "fail";
    return statuses[0] || "none";
  }
  if (typeof value === "object") {
    if (value.status && typeof value.status === "object" && value.status.result) {
      return String(value.status.result).toLowerCase();
    }
    if (typeof value.status === "string") return value.status.toLowerCase();
    if (typeof value.result === "string") return value.result.toLowerCase();
    if (Array.isArray(value.results)) return getStatus(value.results);
    if (value.dkim) return getStatus(value.dkim);
  }
  return "unknown";
}

app.post("/api/analyze", async (req, res) => {
  try {
    const { email, ip, sender, helo } = req.body || {};
    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ error: "Paste a complete raw email (.eml content) first." });
    }
    if (email.length > 1024 * 1024) {
      return res.status(413).json({ error: "Email is too large. Maximum size is 1 MB." });
    }

    // SPF needs the actual connecting IP and SMTP envelope sender.
    // Do not trust an IP address copied from an untrusted email header.
    const options = { mta: "secure-email-gateway.local", strict: true };
    if (ip && ip.trim()) options.ip = ip.trim();
    if (sender && sender.trim()) options.sender = sender.trim();
    if (helo && helo.trim()) options.helo = helo.trim();

    const result = await authenticate(email, options);

    const summary = {
      spf: { status: getStatus(result.spf), details: result.spf ?? null },
      dkim: { status: getStatus(result.dkim), details: result.dkim ?? null },
      dmarc: { status: getStatus(result.dmarc), details: result.dmarc ?? null }
    };

    res.json({
      success: true,
      summary,
      dmarcSkipReason: result.dmarcSkipReason || null,
      authenticationResultsHeader: result.headers || null,
      note: (!ip || !sender)
        ? "SPF may be incomplete: provide the real SMTP client IP and envelope sender for a reliable SPF check."
        : "Results depend on DNS records and the supplied SMTP connection details."
    });
  } catch (error) {
    console.error("Authentication error:", error);
    res.status(422).json({
      error: "The email could not be fully authenticated.",
      details: error.message || "Unknown authentication error",
      hint: "Check that the input is a complete raw email with headers and body, and that DNS/network access is available."
    });
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: "Unexpected server error." });
});

app.listen(PORT, () => {
  console.log(`Secure Email Gateway running at http://localhost:${PORT}`);
});
