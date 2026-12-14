# Secure Email Authentication Gateway with SPF, DKIM and DMARC

Educational cybersecurity project built with HTML, CSS, JavaScript, Node.js, Express and Mailauth.

## Features

- Analyze complete raw email content or an `.eml` file.
- Verify DKIM signatures and DMARC policy using DNS.
- Verify SPF when the real SMTP client IP and envelope sender are provided.
- Display protocol status and detailed authentication output.
- Generate a DKIM RSA key pair and publish the public key in DNS.
- Sign a test email with the generated private key.

## Requirements

- Node.js 20.18.1 or later
- npm
- Internet access for DNS lookups
- A domain you own or are authorized to administer for DNS configuration

## Install and run

Open a terminal in the project folder:

```bash
cd backend
npm install
npm start
```

Open http://localhost:5000 in your browser.

## Test the interface

1. Open the dashboard.
2. Select `samples/sample-email.eml` or paste its content.
3. For a meaningful SPF test, enter the actual IP address of the SMTP server that delivered the message and the actual SMTP MAIL FROM address.
4. Click **Analyze email**.

The sample is intentionally unsigned and uses `example.com` placeholders. It is a UI/demo input, not a guaranteed passing authentication test. DNS results vary and may return none, fail or temporary errors.

## Generate DKIM keys

From the project root:

```bash
node scripts/generate-keys.js yourdomain.com mailshield
```

This creates a 2048-bit RSA key pair in `keys/` and prints a DNS TXT record.

Publish the TXT record at:

`mailshield._domainkey.yourdomain.com`

The public DNS value begins with:

`v=DKIM1; k=rsa; p=...`

Keep the private key secret. Do not commit it to GitHub, send it by email, or share it with anyone.

## Sign a test email

After generating a key:

```bash
node scripts/sign-email.js samples/sample-email.eml yourdomain.com mailshield
```

The signed message is written to `samples/signed-email.eml`. To verify it successfully, publish the matching public DKIM key first and use a message whose From domain aligns with the signing domain for DMARC.

This script creates a DKIM signature; it does not send the email. Send it through an authorized SMTP service that uses the matching domain and key if you want to test the complete sending path.

## Configure SPF

Ask your mail provider for the exact SPF record. A domain should have one SPF TXT record at its root. A generic illustrative example is:

`v=spf1 ip4:203.0.113.10 include:YOUR-MAIL-PROVIDER.example -all`

Replace the example IP and include domain with values supplied by your provider. Do not publish this example unchanged. Avoid creating multiple SPF records.

## Configure DMARC

Start with a monitoring policy:

`v=DMARC1; p=none; rua=mailto:dmarc-reports@yourdomain.com`

Create the mailbox or reporting destination first. Review reports and correct SPF/DKIM alignment before moving to `p=quarantine` and eventually `p=reject`. Do not enforce a strict policy until all legitimate sending services are identified and tested.

## API

`GET /api/health` — service health check.

`POST /api/analyze` — JSON body:

```json
{
  "email": "From: ...\\r\\nTo: ...\\r\\n\\r\\nMessage body",
  "ip": "actual-smtp-client-ip",
  "sender": "actual-envelope-sender@yourdomain.com",
  "helo": "mail.yourdomain.com"
}
```

`ip`, `sender` and `helo` are SMTP transaction information. Do not trust values supplied by an untrusted email sender or arbitrary headers. A production gateway must obtain the connecting IP and MAIL FROM directly from its SMTP session.

## Important limitations

- This is a learning/demo web application, not a production mail transfer agent or spam filter.
- SPF needs the real connecting IP and SMTP envelope sender; a pasted email alone may not provide them.
- DKIM verification requires the full original message, including its headers and body.
- DMARC depends on the visible From domain and aligned SPF or DKIM authentication.
- The app reports authentication evidence; it does not automatically block or deliver mail.
- Use a controlled test domain and authorized test messages. Do not test against systems you do not own or administer.

## Security notes

- Do not paste private or confidential messages into a public deployment.
- Keep private DKIM keys outside version control.
- Use HTTPS, authentication, rate limiting, logging controls and strict upload limits before any real deployment.
- Do not treat a header's existing `Authentication-Results` value as proof; this project performs its own checks.

## Project objective

To demonstrate how SPF, DKIM and DMARC work together to reduce email spoofing and phishing risks by validating sender authorization, message integrity and domain alignment.
