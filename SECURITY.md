<!--
SPDX-FileCopyrightText: 2026 Ciolv

SPDX-License-Identifier: CC-BY-SA-4.0
-->

## Reporting a Vulnerability

I take the security of this software seriously.
If you believe you have found a security vulnerability in this project, I encourage you to report it to me responsibly.

### Scope

SOCStash stores investigations locally. See [Privacy and data handling](PRIVACY.md) for what it stores,
when it reads page content and how clipboard, URL and export actions work.
I prioritize reports of unexpected data transmission, unauthorized access to stashes, capture outside
authorized pages, injection into SIEM pages or unsafe handling of captured data.

Please reproduce problems with synthetic data where possible. Remove credentials, customer information and
internal URLs from attachments, including screenshots and browser traces.

### Contact

Please report vulnerabilities via email to: <Ciolv@proton.me>
Please also include "\[Responsible Disclosure]" within your subject.

### What to Include

To help me understand and resolve the issue quickly, please include:

- A description of the vulnerability and its potential impact.
- Steps to reproduce the issue (including code snippets or configuration details).
- Any proof-of-concept (PoC) code or scripts.
- Your name or handle (optional, for attribution if you wish).

### Encryption (Optional but Recommended)

For sensitive reports, you may encrypt your email using my [PGP Key](#pgp-key).
When reaching out via PGP encrypted email, please also attach your public key or a fingerprint and the keyserver your
key is available at.

### Response Time

I aim to acknowledge receipt of your report within **5 business days**.
I will keep you updated on the status of the investigation and the expected timeline for a fix.

### Disclosure Policy

I follow a coordinated disclosure model:

1. I will work with you to verify and remediate the vulnerability.
2. I request that you do not publicly disclose the vulnerability until we have released a fix or provided a workaround.
3. If no fix is available within **90 days**, we may discuss a joint public disclosure,
or you may disclose the issue yourself if it poses an immediate risk to users.

## Safe Harbor

I consider security research conducted in good faith and in accordance with this policy as authorized.
I will not pursue legal action against researchers who follow these guidelines.

## PGP Key

The following PGP key can be used for secure communication.

```txt
-----BEGIN PGP PUBLIC KEY BLOCK-----
Version: OpenPGP.js v4.10.10
Comment: https://openpgpjs.org

xjMEYuP+fBYJKwYBBAHaRw8BAQdAmXdLhALiqtxdc7Np2P+fkV5VL3Ymrgke
zji4ei7lJVvNIUNpb2x2QHByb3Rvbi5tZSA8Q2lvbHZAcHJvdG9uLm1lPsKP
BBAWCgAgBQJi4/58BgsJBwgDAgQVCAoCBBYCAQACGQECGwMCHgEAIQkQBAie
Bnn7M/cWIQRLv5AtBw1/pxFv8XsECJ4Gefsz95/iAP0SvXWqtRXn83NDuTDF
sD0r3qhdYrPVR1hI+/kV6cN6lwD/SZokqEaWr3JYNige67XFXWc+1llQbLHj
+zqvnQYquwzOOARi4/58EgorBgEEAZdVAQUBAQdA/YffHNtI6w1K2GAuTJKa
o4dCbBbeEhpPEcfuA5Lg1VcDAQgHwngEGBYIAAkFAmLj/nwCGwwAIQkQBAie
Bnn7M/cWIQRLv5AtBw1/pxFv8XsECJ4Gefsz94EcAP9oYiRktETI3oCmfuL3
zOhrSPZN0DyHsYCGoahLTHQVowD/dPTm94o3qofv1IvqaYfyHxIeUOKU4iH7
iW2YWeNQdQM=
=235P
-----END PGP PUBLIC KEY BLOCK-----
```
