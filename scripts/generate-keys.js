// Generate a DKIM RSA key pair for a domain you own or are authorized to manage.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const domain = process.argv[2];
const selector = process.argv[3] || "mailshield";

if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
  console.error("Usage: node scripts/generate-keys.js yourdomain.com [selector]");
  process.exit(1);
}

const keysDir = path.join(__dirname, "../keys");
fs.mkdirSync(keysDir, { recursive: true });

const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" }
});

const privatePath = path.join(keysDir, `${selector}.private.pem`);
fs.writeFileSync(privatePath, privateKey, { mode: 0o600 });
const publicDer = crypto.createPublicKey(publicKey).export({ type: "spki", format: "der" });
const pValue = publicDer.toString("base64");

console.log("\nDKIM key pair generated.");
console.log("Private key saved to:", privatePath);
console.log("\nPublish this TXT record in your DNS:");
console.log(`Name: ${selector}._domainkey.${domain}`);
console.log(`Value: v=DKIM1; k=rsa; p=${pValue}`);
console.log("\nKeep the private key secret. Never publish or commit it.");
