// Sign a raw .eml file using a DKIM private key generated for your domain.
const fs = require("fs");
const path = require("path");
const { dkimSign } = require("mailauth/lib/dkim/sign");

async function main() {
  const [inputFile, domain, selector = "mailshield"] = process.argv.slice(2);
  if (!inputFile || !domain) {
    console.error("Usage: node scripts/sign-email.js samples/sample-email.eml yourdomain.com [selector]");
    process.exit(1);
  }

  const keyPath = path.join(__dirname, `../keys/${selector}.private.pem`);
  if (!fs.existsSync(keyPath)) {
    throw new Error(`Private key not found: ${keyPath}. Generate it first.`);
  }
  const message = fs.readFileSync(inputFile);
  const result = await dkimSign(message, {
    canonicalization: "relaxed/relaxed",
    algorithm: "rsa-sha256",
    signTime: new Date(),
    signatureData: [{
      signingDomain: domain,
      selector,
      privateKey: fs.readFileSync(keyPath)
    }]
  });

  if (result.errors.length || !result.signatures) {
    console.error("DKIM signing failed:", result.errors);
    process.exit(1);
  }

  const output = path.join(__dirname, "../samples/signed-email.eml");
  fs.writeFileSync(output, result.signatures + message);
  console.log("Signed email saved to:", output);
  console.log("Verify it only after publishing the matching public DNS key.");
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
