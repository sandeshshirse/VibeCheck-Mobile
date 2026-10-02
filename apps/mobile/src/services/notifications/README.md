# notifications adapter — implementation pending

Keep remote SDK calls here, not inside screens. Read docs/architecture/API_CONTRACTS.md and docs/security/SECURITY.md first.
The current app uses local preview state. Do not silently point it at a production Firebase project.
Provide typed adapters with loading, cancellation, retry and permission errors. Add emulator/device tests before replacing preview providers.
