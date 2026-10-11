# College Tribes — emulator lifecycle and access contract

This slice implements open, college-scoped Tribe creation, discovery, details,
membership and owner archiving through trusted callables on
`demo-vibecheck-local`. It does not implement messages, plans, private or
invite-only groups, ownership transfer, member moderation or cloud rollout.

## Lifecycle

An active Tribe has a validated name (1–48 characters), description
(1–240 characters), one existing configured category (`travel`, `movies`,
`study`, `gossip`, `coding`, or `sports`), and matching preset artwork. The
creator becomes the immutable Tribe owner and first member in the same
transaction. A deterministic Tribe ID derived from the authenticated owner and
validated idempotency key makes create retries return the same result.
College VP status is unrelated and is never granted or changed by Tribe
ownership.

Active Tribes may be browsed by eligible students belonging to that college.
An eligible student can join once or leave; repeated join/leave calls are
idempotent. The owner cannot leave while the Tribe is active, so an active
Tribe cannot become ownerless. Only its owner may archive it, with explicit
confirmation in the client. Archiving closes it to new joins and removes it
from active browsing. Existing member records remain until members leave;
the owner may leave after archive. There is no unarchive or ownership transfer
in this slice.

## Access and returned data

Every callable requires Auth and rechecks that the actor has an approved
`student` membership and completed profile plus introductory Vibe setup in
the selected college. VP, pending, rejected, revoked, incomplete, signed-out
and cross-college actors cannot participate. A Tribe ID is always resolved
under the caller's validated college path; client-supplied college IDs never
grant scope by themselves.

Tribe and membership documents are server-only. Client writes, reads and
queries are denied. Responses contain only Tribe ID, name, description,
configured category, preset-artwork ID, active/archived state, current-user
membership/owner flags, timestamps and a server-computed eligible member
count. They do not return member rosters or member UIDs. Counts are computed
from currently eligible memberships, not client values or stale membership
rows. Revoked/incomplete accounts are excluded from counts and are denied on
every operation; the next list/detail/mutation refresh recomputes the count.

Blocking does not remove either person from a shared Tribe and does not
silently alter membership. Tribe details disclose no roster, so they do not
reveal who blocked whom. Because messages are not implemented here, no claim
is made about hiding existing room content. Future member displays and
messages must apply a neutral pair-aware policy without exposing the blocker.

## Preview and unavailable environments

The existing local seeded Tribe conversations/plans remain preview-only and
are isolated from connected data. In emulator mode the app shows trusted
Tribe metadata and membership with conversation explicitly unavailable. In
development/cloud mode the service reports unavailable and never falls back
to preview membership or sample conversations.
