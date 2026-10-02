import React, { useState, useRef, useEffect } from "react";
import { View, Text, TextInput } from "react-native";
import {
  VPFrame,
  Choices,
  VPToggle,
  useCampusSouls,
  useVPDirty,
} from "../../../shared/components/VPUI";
import {
  EntryField,
  EntryLink,
  EntryNote,
  entryStyles as s,
} from "../../../shared/components/EntryUI";
import {
  SchoolHero,
  CampusMark,
} from "../../../shared/components/CampusArtwork";
import { VPHero } from "../../../shared/components/VPArtwork";
import { BrandSurface, currentBrand } from "../../../shared/components/BrandUI";
import { Avatar } from "../../../shared/components/Artwork";
import { navigateStudentRoute } from "../../../navigation/studentRoutes.cjs";
import {
  Action,
  Heading,
  Sheet,
  PrimaryAction,
} from "../../../shared/components/Primitives";
import { useAdmin, GroupPrefs } from "../../admin-onboarding/state/Admin";
import { useVP, souls, OWNER } from "../../vp-control/state/VP";
import { colors as c } from "../../../shared/theme/tokens";
function useGroup(route: any) {
  const a = useAdmin(),
    v = useVP(),
    active = useCampusSouls();
  const id = route?.params?.id || "campus",
    index = Number(id.replace("topic-", "")),
    name = id === "campus" ? a.data.name : a.data.zones[index];
  const prefs: GroupPrefs = a.data.groupPrefs[id] || {
    description:
      id === "campus"
        ? a.data.description
        : "A place for people who share this interest.",
    category: id === "campus" ? "College community" : "Interest group",
    postAudience: "All members",
    inviteAudience: "VPs only",
    approval: true,
    mute: false,
    members: id === "campus" || index < 6 ? active.map((m) => m.id) : [],
  };
  const members =
    id === "campus"
      ? active
      : active.filter((m) => prefs.members.includes(m.id));
  const role = (id: string) =>
    v.data.vps.includes(id)
      ? id === OWNER
        ? "Creator VP"
        : "VP"
      : v.data.moderators.includes(id)
        ? "Moderator"
        : "Member";
  return { a, v, active, id, index, name, prefs, members, role };
}
export function GMGroupsScreen({ navigation }: any) {
  const a = useAdmin(),
    v = useVP(),
    members = useCampusSouls();
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All"),
    [name, setName] = useState(""),
    [error, setError] = useState("");
  const input = useRef<TextInput>(null);
  const groups = [
    { id: "campus", title: a.data.name, type: "College community" },
    ...a.data.zones.map((title, i) => ({
      id: `topic-${i}`,
      title,
      type: a.data.groupPrefs[`topic-${i}`]?.category || "Interest group",
    })),
  ];
  const found = groups.filter(
    (g) =>
      g.title.toLowerCase().includes(query.toLowerCase().trim()) &&
      (filter === "All" || g.type === filter),
  );
  return (
    <VPFrame
      navigation={navigation}
      title="YOUR GROUPS & COMMUNITY"
      permission="groups"
    >
      <SchoolHero
        title="Build the best community."
        body="Manage your campus and its connected topic groups."
      />
      <EntryLink
        label="Create new group"
        onPress={() => navigation.navigate("GMCreate")}
      />
      <EntryLink
        label="College clubs · Coming soon"
        onPress={() => navigation.navigate("Clubs", { admin: true })}
      />
      <EntryField
        label="Search managed groups"
        value={query}
        onChange={setQuery}
        inputRef={input}
      />
      {query && (
        <EntryLink
          label="Clear managed group search"
          onPress={() => {
            setQuery("");
            input.current?.focus();
          }}
        />
      )}
      <Choices
        label="Group filter"
        value={filter}
        options={[
          "All",
          "College community",
          "Department",
          "Club",
          "Interest group",
        ]}
        onChange={setFilter}
      />
      <Text style={s.small}>{found.length} matching groups</Text>
      {found.map((g) => (
        <View key={g.id} style={s.card}>
          <View style={s.row}>
            <CampusMark
              size={58}
              primary={a.data.primary}
              preset={
                g.id === "campus"
                  ? a.data.preset
                  : a.data.groupPrefs[g.id]?.icon || "book"
              }
            />
            <View style={{ flex: 1 }}>
              <Text style={s.bold}>{g.title}</Text>
              <Text style={s.small}>{g.type}</Text>
            </View>
          </View>
          <EntryLink
            label={
              g.id === "campus"
                ? "Manage college community"
                : `Manage group ${g.title}`
            }
            onPress={() => navigation.navigate("GMDetail", { id: g.id })}
          />
        </View>
      ))}
      {!found.length && (
        <EntryNote>
          No matching groups. Clear the search or choose All.
        </EntryNote>
      )}
      <Heading>QUICK TOPIC CREATION</Heading>
      <EntryField
        label="VP new topic group"
        value={name}
        onChange={setName}
        maxLength={40}
      />
      <EntryLink
        label="Add VP topic group"
        disabled={a.busy}
        onPress={async () => {
          if (!v.can("groups")) return;
          if (
            name.trim().length < 3 ||
            a.data.zones.length >= 20 ||
            a.data.zones.some(
              (z) => z.toLowerCase() === name.trim().toLowerCase(),
            )
          ) {
            setError(
              "Use a unique 3–40 character topic name. Maximum 20 topics.",
            );
            return;
          }
          if (await a.save({ zones: [...a.data.zones, name.trim()] })) {
            setName("");
            setError("");
          }
        }}
      />
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      <EntryLink
        label="Manage campus branding"
        onPress={() => navigation.navigate("BrandHome")}
      />
      <EntryLink
        label="Edit community details"
        onPress={() => navigation.navigate("AdminCreateGroup")}
      />
      <EntryLink
        label="College information"
        onPress={() => navigation.navigate("CollegeInfo")}
      />
      <EntryLink
        label="Manage DNA categories"
        onPress={() => navigation.navigate("VPDNA")}
      />
    </VPFrame>
  );
}
export function GMCreateScreen({ navigation }: any) {
  const a = useAdmin(),
    v = useVP();
  const [name, setName] = useState(""),
    [description, setDescription] = useState(""),
    [category, setCategory] = useState("Interest group"),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const guard = useVPDirty(navigation, !saved && !!(name || description));
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  return (
    <VPFrame
      navigation={navigation}
      title="CREATE A CAMPUS GROUP"
      permission="groups"
      action="Create campus topic group"
      onAction={async () => {
        if (!v.can("groups")) return;
        if (
          name.trim().length < 3 ||
          !description.trim() ||
          a.data.zones.length >= 20 ||
          a.data.zones.some(
            (n) => n.toLowerCase() === name.trim().toLowerCase(),
          )
        ) {
          setError(
            "Use a unique group name (3–40 characters) and a short description. Maximum 20 topic groups.",
          );
          return;
        }
        const id = `topic-${a.data.zones.length}`;
        if (
          await a.save({
            zones: [...a.data.zones, name.trim()],
            groupPrefs: {
              ...a.data.groupPrefs,
              [id]: {
                icon: "book",
                description: description.trim(),
                category,
                postAudience: "All members",
                inviteAudience: "VPs only",
                approval: true,
                mute: false,
                members: [],
              },
            },
          })
        )
          setSaved(true);
      }}
    >
      <SchoolHero
        title="A new corner of your campus."
        body="Create a club, department or interest group within your own college community."
      />
      <EntryField
        label="New group name"
        value={name}
        onChange={setName}
        maxLength={40}
      />
      <EntryField
        label="New group description"
        value={description}
        onChange={setDescription}
        maxLength={160}
        multiline
      />
      <Choices
        label="New group category"
        value={category}
        options={["Department", "Club", "Interest group"]}
        onChange={setCategory}
      />
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      <EntryNote>
        The new topic is a local catalogue and membership preview. Live rooms
        need backend provisioning.
      </EntryNote>
      {guard}
    </VPFrame>
  );
}
export function GMDetailScreen({ navigation, route }: any) {
  const g = useGroup(route);
  return (
    <VPFrame navigation={navigation} title="GROUP DETAILS" permission="groups">
      {g.name ? (
        <>
          <SchoolHero title={g.name} body={g.prefs.description} />
          <BrandSurface
            config={
              g.id === "campus"
                ? currentBrand(g.a.data)
                : {
                    ...currentBrand(g.a.data),
                    name: g.name,
                    preset: g.prefs.icon,
                    icon: "shield",
                    logo: "",
                  }
            }
            compact
          />
          <View style={[s.card, { backgroundColor: c.yellow }]}>
            <Text style={s.bold}>
              {g.members.length} members ·{" "}
              {g.a.data.events.filter((e) => e.group === g.id).length} events
            </Text>
            <Text style={s.text}>
              {g.v.data.vps.length}/3 campus VPs · {g.v.data.moderators.length}{" "}
              moderators
            </Text>
          </View>
          {[
            ["GMMembers", "Group members"],
            ["GMEvents", "Group events"],
            ["GMSettings", "Group settings"],
          ].map(([dest, title]) => (
            <EntryLink
              key={dest}
              label={title}
              onPress={() => navigation.navigate(dest, { id: g.id })}
            />
          ))}
          <EntryLink
            label="Announce to this topic"
            onPress={() =>
              navigation.navigate("VPComposeAnnouncement", {
                audience: g.id === "campus" ? "All Souls" : g.name,
              })
            }
          />
          <EntryLink
            label="Create topic poll"
            onPress={() =>
              navigation.navigate("VPComposePoll", {
                audience: g.id === "campus" ? "All Souls" : g.name,
              })
            }
          />
          {g.id !== "campus" && g.index < 6 && (
            <EntryLink
              label={`Open ${g.name} conversation`}
              onPress={() =>
                navigateStudentRoute(navigation, "TribeRoom", {
                  id: [
                    "travel",
                    "movies",
                    "study",
                    "gossip",
                    "coding",
                    "sports",
                  ][g.index],
                })
              }
            />
          )}
          <EntryLink
            label="College information"
            onPress={() => navigation.navigate("CollegeInfo")}
          />
          <EntryNote>
            Roles are scoped to this campus. The creator remains permanent and
            no more than three people can hold VP seats.
          </EntryNote>
        </>
      ) : (
        <EntryNote>Group not found. Return to Groups.</EntryNote>
      )}
    </VPFrame>
  );
}
export function GMMembersScreen({ navigation, route }: any) {
  const g = useGroup(route);
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All");
  const input = useRef<TextInput>(null);
  const found = g.members.filter(
    (m) =>
      (m.name + " " + m.username)
        .toLowerCase()
        .includes(query.toLowerCase().trim()) &&
      (filter === "All" ||
        (filter === "VPs" && g.v.data.vps.includes(m.id)) ||
        (filter === "Moderators" && g.v.data.moderators.includes(m.id)) ||
        (filter === "Members" &&
          !g.v.data.vps.includes(m.id) &&
          !g.v.data.moderators.includes(m.id))),
  );
  return (
    <VPFrame
      navigation={navigation}
      title="GROUP MEMBERS"
      permission="members"
      action="Add students to group"
      onAction={() => navigation.navigate("GMAdd", { id: g.id })}
    >
      <VPHero
        kind="members"
        title={g.name}
        body="Original names, public handles and campus roles. All displayed records are fictional."
      />
      <EntryField
        label="Search group members"
        value={query}
        onChange={setQuery}
        inputRef={input}
      />
      {query && (
        <EntryLink
          label="Clear group member search"
          onPress={() => {
            setQuery("");
            input.current?.focus();
          }}
        />
      )}
      <Choices
        label="Member role filter"
        value={filter}
        options={["All", "VPs", "Moderators", "Members"]}
        onChange={setFilter}
      />
      <Text style={s.small}>{found.length} matching members</Text>
      {found.map((m) => (
        <View key={m.id} style={s.card}>
          <View style={s.row}>
            <Avatar variant={m.variant} size={58} />
            <View style={{ flex: 1 }}>
              <Text style={s.bold}>{m.name}</Text>
              <Text style={s.small}>
                @{m.username} · {g.role(m.id)}
              </Text>
            </View>
          </View>
          <EntryLink
            label={`Promote ${m.name}`}
            disabled={m.id === OWNER}
            onPress={() =>
              navigation.navigate("GMPromote", { id: g.id, member: m.id })
            }
          />
          <EntryLink
            label={`Remove ${m.name} from group`}
            disabled={g.v.data.vps.includes(m.id)}
            onPress={() =>
              navigation.navigate("GMRemove", { id: g.id, member: m.id })
            }
          />
          {g.v.data.vps.includes(m.id) && (
            <Text style={s.small}>
              Protected VP seat. The creator cannot be removed.
            </Text>
          )}
        </View>
      ))}
      {!found.length && (
        <EntryNote>
          No matching members. Clear search or add a verified campus student.
        </EntryNote>
      )}
    </VPFrame>
  );
}
export function GMAddScreen({ navigation, route }: any) {
  const g = useGroup(route);
  const [target, setTarget] = useState("");
  const candidates =
    g.id === "campus"
      ? souls.filter(
          (m) =>
            g.v.data.removed.includes(m.id) && !g.a.data.removed.includes(m.id),
        )
      : g.active.filter((m) => !g.members.some((x) => x.id === m.id));
  return (
    <VPFrame navigation={navigation} title="ADD STUDENTS" permission="members">
      <VPHero
        kind="shield"
        title="Verified people, stronger groups."
        body={
          g.id === "campus"
            ? "Review waiting students or restore an approved sample member. Verification cannot be bypassed."
            : "Choose an active approved campus member for this topic group."
        }
      />
      {candidates.map((m) => (
        <View key={m.id} style={s.card}>
          <Text style={s.bold}>{m.name}</Text>
          <Text style={s.small}>@{m.username}</Text>
          <EntryLink
            label={`Add ${m.name} to group`}
            onPress={() => setTarget(m.id)}
          />
        </View>
      ))}
      {!candidates.length && (
        <EntryNote>No eligible students to add right now.</EntryNote>
      )}
      <EntryLink
        label="Review student join requests"
        onPress={() => navigation.navigate("VPSouls")}
      />
      <Sheet
        title="Add this student to the group?"
        visible={!!target}
        onClose={() => setTarget("")}
      >
        <Text style={s.text}>
          {souls.find((m) => m.id === target)?.name} will be added to {g.name}{" "}
          in this local preview.
        </Text>
        <PrimaryAction
          tone="admin"
          label="Confirm student addition"
          disabled={g.a.busy || g.v.busy}
          onPress={async () => {
            if (!g.v.can("members")) return;
            const okay =
              g.id === "campus"
                ? await g.v.commit(
                    { removed: g.v.data.removed.filter((id) => id !== target) },
                    "Restored approved sample member",
                    "members",
                  )
                : await g.a.save({
                    groupPrefs: {
                      ...g.a.data.groupPrefs,
                      [g.id]: {
                        ...g.prefs,
                        members: [...g.prefs.members, target],
                      },
                    },
                  });
            if (okay) {
              setTarget("");
              navigation.goBack();
            }
          }}
        />
      </Sheet>
    </VPFrame>
  );
}
export function GMPromoteScreen({ navigation, route }: any) {
  const g = useGroup(route);
  const m = g.members.find((m) => m.id === route.params?.member);
  const [role, setRole] = useState("Moderator"),
    [confirm, setConfirm] = useState(false);
  const owner = g.v.data.actor === OWNER;
  const unavailable =
    !m ||
    m.id === OWNER ||
    g.v.data.vps.includes(m.id) ||
    (role === "VP" && (!owner || g.v.data.vps.length >= 3));
  return (
    <VPFrame
      navigation={navigation}
      title="PROMOTE MEMBER"
      permission="members"
      disabled={unavailable}
      action="Review member promotion"
      onAction={() => setConfirm(true)}
    >
      {m ? (
        <>
          <View style={[s.card, { alignItems: "center" }]}>
            <Avatar size={115} variant={m.variant} />
            <Text style={s.bold}>{m.name}</Text>
            <Text style={s.text}>@{m.username}</Text>
            <Text style={s.small}>Current role: {g.role(m.id)}</Text>
          </View>
          <Choices
            label="Promote to"
            value={role}
            options={["Moderator", "VP"]}
            onChange={setRole}
          />
          <EntryNote>
            {role === "VP"
              ? `${g.v.data.vps.length}/3 VP seats occupied. Only the creator can appoint a VP.`
              : "Moderators are labelled helpers for public group activity. Their production permissions require backend enforcement."}
          </EntryNote>
          {unavailable && (
            <Text style={s.error}>
              This promotion is unavailable. The creator is permanent; existing
              VPs retain their seats and all three VP seats may already be
              occupied.
            </Text>
          )}
        </>
      ) : (
        <EntryNote>This member is no longer active in the group.</EntryNote>
      )}
      <Sheet
        title="Confirm this role change?"
        visible={confirm}
        onClose={() => setConfirm(false)}
      >
        <Text style={s.text}>
          {m?.name} will become a campus {role}. Creator ownership and
          private-message restrictions stay unchanged.
        </Text>
        <PrimaryAction
          tone="admin"
          label="Confirm member promotion"
          disabled={unavailable || g.v.busy}
          onPress={async () => {
            if (!m) return;
            const okay =
              role === "VP"
                ? await g.v.seat(m.id, true)
                : await g.v.commit(
                    {
                      moderators: [...new Set([...g.v.data.moderators, m.id])],
                    },
                    `Promoted ${m.username} to moderator`,
                    "members",
                  );
            if (okay) {
              setConfirm(false);
              navigation.goBack();
            }
          }}
        />
      </Sheet>
    </VPFrame>
  );
}
export function GMRemoveScreen({ navigation, route }: any) {
  const g = useGroup(route);
  const m = g.members.find((m) => m.id === route.params?.member);
  const [reason, setReason] = useState(""),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false);
  const protectedSeat = !m || g.v.data.vps.includes(m.id);
  const guard = useVPDirty(navigation, !!note && !confirm);
  return (
    <VPFrame
      navigation={navigation}
      title="REMOVE MEMBER"
      permission="members"
      disabled={protectedSeat}
      action="Review member removal"
      onAction={() => {
        if (protectedSeat) {
          setError("VP seats are protected. The creator can never be removed.");
          return;
        }
        if (!reason) {
          setError("Choose a reason for removal.");
          return;
        }
        setError("");
        setConfirm(true);
      }}
    >
      {m && (
        <View style={[s.card, { alignItems: "center" }]}>
          <Avatar size={115} variant={m.variant} />
          <Text style={s.bold}>{m.name}</Text>
          <Text style={s.text}>@{m.username}</Text>
          <Text style={s.small}>Current role: {g.role(m.id)}</Text>
        </View>
      )}
      <Choices
        label="Removal reason"
        value={reason}
        options={[
          "Left the college",
          "Community rules",
          "Requested removal",
          "Other",
        ]}
        onChange={setReason}
      />
      <EntryField
        label="Removal note (optional)"
        value={note}
        onChange={setNote}
        maxLength={120}
        multiline
      />
      <Text style={s.small}>{note.length}/120</Text>
      <EntryNote>
        {g.id === "campus"
          ? "This removes local campus membership. Approved records can be restored from Add students."
          : "This removes topic membership only. College membership stays active."}
      </EntryNote>
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Sheet
        title="Remove this member?"
        visible={confirm}
        onClose={() => setConfirm(false)}
      >
        <Text style={s.text}>
          Remove {m?.name} from {g.name}. Reason: {reason}. {note}
        </Text>
        <PrimaryAction
          tone="admin"
          label="Confirm group member removal"
          disabled={protectedSeat || g.a.busy || g.v.busy}
          onPress={async () => {
            if (!m || !g.v.can("members")) return;
            const okay =
              g.id === "campus"
                ? await g.v.commit(
                    {
                      removed: [...g.v.data.removed, m.id],
                      moderators: g.v.data.moderators.filter(
                        (id) => id !== m.id,
                      ),
                    },
                    `Removed ${m.username}: ${reason}`,
                    "members",
                  )
                : await g.a.save({
                    groupPrefs: {
                      ...g.a.data.groupPrefs,
                      [g.id]: {
                        ...g.prefs,
                        members: g.prefs.members.filter((id) => id !== m.id),
                      },
                    },
                  });
            if (okay) {
              setNote("");
              setConfirm(false);
              navigation.goBack();
            }
          }}
        />
      </Sheet>
      {guard}
    </VPFrame>
  );
}
export function GMSettingsScreen({ navigation, route }: any) {
  const g = useGroup(route);
  const [prefs, setPrefs] = useState(g.prefs),
    [saved, setSaved] = useState(false);
  const initial = useRef(JSON.stringify(g.prefs));
  const guard = useVPDirty(
    navigation,
    !saved && JSON.stringify(prefs) !== initial.current,
  );
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  return (
    <VPFrame
      navigation={navigation}
      title="GROUP SETTINGS"
      permission="groups"
      action="Save group settings"
      onAction={async () => {
        if (
          g.v.can("groups") &&
          (await g.a.save({
            groupPrefs: { ...g.a.data.groupPrefs, [g.id]: prefs },
          }))
        )
          setSaved(true);
      }}
    >
      <VPHero
        kind="campus"
        title={g.name}
        body="Keep group information and local participation preferences together."
      />
      <EntryLink
        label="Edit group name & identity"
        onPress={() =>
          navigation.navigate(g.id === "campus" ? "BrandIdentity" : "GMEdit", {
            id: g.id,
          })
        }
      />
      <Choices
        label="Group mark"
        value={prefs.icon}
        options={[
          "shield",
          "book",
          "torch",
          "columns",
          "tree",
          "lion",
          "laurel",
        ]}
        onChange={(icon) => setPrefs({ ...prefs, icon })}
      />
      <CampusMark preset={prefs.icon} primary={g.a.data.primary} />
      <View style={s.card}>
        <Text style={s.bold}>Who can add members?</Text>
        <Text style={s.text}>
          VPs only. Student verification remains required.
        </Text>
      </View>
      <EntryField
        label="Group description"
        value={prefs.description}
        onChange={(description) => setPrefs({ ...prefs, description })}
        maxLength={160}
        multiline
      />
      <Choices
        label="Group category"
        value={prefs.category}
        options={["College community", "Department", "Club", "Interest group"]}
        onChange={(category) => setPrefs({ ...prefs, category })}
      />
      <Choices
        label="Who can post?"
        value={prefs.postAudience}
        options={["VPs only", "VPs & moderators", "All members"]}
        onChange={(postAudience) => setPrefs({ ...prefs, postAudience })}
      />
      <Choices
        label="Who can invite?"
        value={prefs.inviteAudience}
        options={["VPs only", "VPs & moderators", "All members"]}
        onChange={(inviteAudience) => setPrefs({ ...prefs, inviteAudience })}
      />
      <VPToggle
        label="Public post approval"
        value={prefs.approval}
        onChange={(approval) => setPrefs({ ...prefs, approval })}
      />
      <VPToggle
        label="Mute group notifications"
        value={prefs.mute}
        onChange={(mute) => setPrefs({ ...prefs, mute })}
      />
      <EntryNote>
        Posting and notification preferences are saved for this local group
        preview. Live posting, moderation queues and notification delivery are
        not connected. Only VPs manage membership; invitations do not bypass ID
        verification.
      </EntryNote>
      {guard}
    </VPFrame>
  );
}
export function GMEditScreen({ navigation, route }: any) {
  const g = useGroup(route);
  const [name, setName] = useState(g.name || ""),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const guard = useVPDirty(navigation, !saved && name !== g.name);
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  return (
    <VPFrame
      navigation={navigation}
      title="EDIT GROUP NAME"
      permission="groups"
      action="Save topic group name"
      onAction={async () => {
        if (!g.v.can("groups")) return;
        if (
          g.id === "campus" ||
          !g.name ||
          name.trim().length < 3 ||
          g.a.data.zones.some(
            (z, i) =>
              i !== g.index && z.toLowerCase() === name.trim().toLowerCase(),
          )
        ) {
          setError("Use a unique topic name of at least 3 characters.");
          return;
        }
        if (
          await g.a.save({
            zones: g.a.data.zones.map((z, i) =>
              i === g.index ? name.trim() : z,
            ),
          })
        )
          setSaved(true);
      }}
    >
      <EntryField
        label="Topic group name"
        value={name}
        onChange={setName}
        maxLength={40}
      />
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      {guard}
    </VPFrame>
  );
}
export function GMEventsScreen({ navigation, route }: any) {
  const g = useGroup(route);
  const events = g.a.data.events.filter((e) => e.group === g.id);
  return (
    <VPFrame
      navigation={navigation}
      title="GROUP EVENTS"
      permission="groups"
      action="Create group event"
      onAction={() => navigation.navigate("GMCreateEvent", { id: g.id })}
    >
      <SchoolHero title="Meet around something you love." body={g.name} />
      {events.map((e) => (
        <View key={e.id} style={s.card}>
          <Text style={s.bold}>{e.title}</Text>
          <Text style={s.text}>{e.date}</Text>
          <Text style={s.small}>{e.venue}</Text>
        </View>
      ))}
      {!events.length && (
        <EntryNote>No local events yet. Create a campus meetup.</EntryNote>
      )}
    </VPFrame>
  );
}
export function GMCreateEventScreen({ navigation, route }: any) {
  const g = useGroup(route);
  const [title, setTitle] = useState(""),
    [date, setDate] = useState(""),
    [venue, setVenue] = useState(""),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const guard = useVPDirty(navigation, !saved && !!(title || date || venue));
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  return (
    <VPFrame
      navigation={navigation}
      title="CREATE GROUP EVENT"
      permission="groups"
      action="Save local group event"
      onAction={async () => {
        if (!g.v.can("groups")) return;
        if (
          !title.trim() ||
          !date.trim() ||
          !venue.trim() ||
          g.a.data.events.length >= 30
        ) {
          setError("Add a title, timing and venue. Maximum 30 local events.");
          return;
        }
        if (
          await g.a.save({
            events: [
              {
                id: `event-${Date.now()}`,
                group: g.id,
                title: title.trim(),
                date: date.trim(),
                venue: venue.trim(),
              },
              ...g.a.data.events,
            ],
          })
        )
          setSaved(true);
      }}
    >
      <EntryField
        label="Group event title"
        value={title}
        onChange={setTitle}
        maxLength={80}
      />
      <EntryField
        label="Event timing (include date and IST)"
        value={date}
        onChange={setDate}
        maxLength={60}
      />
      <EntryField
        label="Event venue"
        value={venue}
        onChange={setVenue}
        maxLength={100}
      />
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      <EntryNote>
        Timing is descriptive text for a local event card, not a scheduled
        notification.
      </EntryNote>
      {guard}
    </VPFrame>
  );
}
