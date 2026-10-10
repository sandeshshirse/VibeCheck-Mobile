# Connection requests and accepted connections

## Scope and identity

This slice implements only student connection requests and accepted
connections. It uses the existing Expo Discover, profile, Requests and Friends
screens. Preview remains device-local. Emulator calls are restricted to
`demo-vibecheck-local`; development mode reports that the service is
unavailable without showing preview data. There are no notifications, matching
scores or chat. Accepting a connection never automatically shares DNA answers.

Each relationship is one document at
`colleges/{collegeId}/connections/{pairId}`. `pairId` is a SHA-256 digest of
the college ID and the two distinct, lexically sorted Auth UIDs, so both request
directions resolve to one record. The record stores only college ID, the
canonical participant UID pair, current sender/recipient, state and server
timestamps, including `acceptedAt`, a fresh generation set whenever a pending
request becomes accepted. Client Firestore access is denied; callables return
only state, timestamps and the other eligible student's Discover public-card
allowlist. Answer sharing is a separate per-answer owner action; connection
removal makes current shared reads fail, and reconnecting uses a new
`acceptedAt` so prior consent cannot return automatically. See
`DNA_CATALOGUE.md` for the separate shared-answer contract.

## State transitions (defined before implementation)

| Current state | Command and authorization | Next state/result |
|---|---|---|
| absent | sender requests recipient | `pending`; create one canonical pair |
| `pending` | same sender repeats request | unchanged `pending`; idempotent duplicate result |
| `pending` | reverse participant requests | `accepted`; reciprocal intent accepts the existing request atomically |
| `pending` | recipient accepts | `accepted` |
| `pending` | recipient declines | `declined` |
| `pending` | sender cancels | `cancelled` |
| `accepted` | either participant requests again | unchanged `accepted`; already-connected result |
| `accepted` | either participant removes | `removed` |
| `declined`, `cancelled`, or `removed` | either participant starts a new request | new `pending` state with the new sender and recipient |

Only the recipient can decide a pending request; only the sender can cancel;
either participant can remove an accepted relationship. Repeating the same
terminal decision is idempotent. A conflicting concurrent decision fails with
`failed-precondition`; transaction retries re-read the canonical pair, so
concurrent opposite requests cannot create duplicate records. Every read and
mutation revalidates both participants' approved student membership and
completed onboarding in this college. Revoked or newly ineligible peers are
omitted from reads and cannot be acted on.

All relationship documents remain server-only. No participant read rule or
listener is added. The owner-only `publicProfiles` direct-read policy remains
unchanged; peer cards are projected by trusted handlers.

## Callables

- `sendConnectionRequest({ collegeId, targetUid })`
- `listConnections({ collegeId, cursor? })`
- `respondConnectionRequest({ collegeId, senderUid, decision })`
- `cancelConnectionRequest({ collegeId, recipientUid })`
- `removeConnection({ collegeId, otherUid })`

The client never submits its own UID, role, status, pair ID, or timestamps as
authority. No call is used in preview. See `API_CONTRACTS.md` and `DATA_MODEL.md`
for the wider schema and security constraints.
