# Personal DMs — implementation pending

UI transport, secure device key storage and an independently reviewed E2EE protocol/SDK must be designed together.
Do not add custom cryptography, plaintext fallbacks, server-held private keys, or VP access to message contents.
Decide multi-device, identity verification, recovery and encrypted attachments before coding. See docs/security/E2EE.md.
