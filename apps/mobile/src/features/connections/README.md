# Connections

The existing Requests and Friends routes retain the local fictional preview.
In explicit emulator mode, they use the trusted connection callables against
`demo-vibecheck-local`. Development mode shows a service-unavailable state and
never substitutes sample people. The provider clears remote records when the
Auth UID, college, membership phase or completed-setup scope changes and reloads
when request/friend screens regain focus.

Remote requests expose only relationship metadata and the Discover public-card
allowlist. Private answers, contact details, DNA sharing, matching, chat and
notifications are not part of this feature. See [CONNECTIONS.md](../../../../../docs/architecture/CONNECTIONS.md)
for the pair identity, transitions and authorization contract.
