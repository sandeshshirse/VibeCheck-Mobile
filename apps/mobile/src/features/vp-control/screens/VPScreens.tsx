import {
  GMGroupsScreen,
  GMDetailScreen,
} from "../../group-management/screens/GroupScreens";
import React, { useState, useRef, useEffect } from "react";
import { View, Text, TextInput, Image, Platform, Share } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { chooseImage, imageSelectionError } from "../../../shared/browser/imagePicker";
import { useCommunityDNA } from "../../dna/state/CommunityDNA";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  VPFrame,
  VPTile,
  Choices,
  VPToggle,
  useVPDirty,
  useCampusSouls,
} from "../../../shared/components/VPUI";
import {
  VPHero,
  CampusHero,
  EngagementChart,
  VPSticker,
  VPArt,
} from "../../../shared/components/VPArtwork";
import {
  EntryField,
  EntryLink,
  EntryNote,
  entryStyles as s,
} from "../../../shared/components/EntryUI";
import {
  PrimaryAction,
  Sheet,
  Action,
  Heading,
} from "../../../shared/components/Primitives";
import { GroupBrand } from "../../../shared/components/AdminUI";
import { Avatar, Icon } from "../../../shared/components/Artwork";
import { TribeEntrance } from "../../../shared/components/TribeArtwork";
import { DNACard } from "../../../shared/components/DNACard";
import { useAdmin } from "../../admin-onboarding/state/Admin";
import {
  useVP,
  souls,
  OWNER,
  Permission,
  vpPermissions,
  localDate,
  DNACategory,
} from "../state/VP";
import { useOnboarding } from "../../onboarding/state/Onboarding";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
import { listPendingCollegeApplications, reviewCollegeApplication } from "../../../services/firebase/onboardingService";
import type { PendingCollegeApplication } from "../../../services/firebase/onboardingService";
import { navigateStudentRoute } from "../../../navigation/studentRoutes.cjs";
const quick: [string, string, VPArt][] = [
  ["VPSouls", "Review join requests", "shield"],
  ["VPComposeAnnouncement", "Create announcement", "announce"],
  ["VPComposePoll", "Create poll", "poll"],
  ["VPAnalytics", "Group analytics", "report"],
  ["VPManage", "Manage VPs", "members"],
  ["VPDNA", "Manage DNA categories", "dna"],
];
function Links({ navigation, items }: { navigation: any; items: string[][] }) {
  return (
    <>
      {items.map(([route, label]) => (
        <EntryLink
          key={route}
          label={label}
          tint={c.white}
          onPress={() =>
            route === "AdminMemberPreview"
              ? navigateStudentRoute(navigation, route)
              : navigation.navigate(route)
          }
        />
      ))}
    </>
  );
}
export function VPDashboardScreen({ navigation }: any) {
  const a = useAdmin(),
    v = useVP(),
    members = useCampusSouls();
  const firebase = useFirebaseSession();
  if (firebase.mode === "development") return <VPFrame navigation={navigation} title="COLLEGE REVIEW UNAVAILABLE" backendAuthorized>
    <EntryNote tint={c.lavender}>Cloud onboarding and review services are unavailable in this build until the reviewed backend is deployed. No preview queue or approval fallback will be used.</EntryNote>
    <EntryLink label="Sign out" disabled={firebase.busy} onPress={() => firebase.signOut().catch(() => undefined)} />
  </VPFrame>;
  if (firebase.mode === "emulator") return <VPFrame navigation={navigation} title="YOUR COLLEGE REVIEW" backendAuthorized>
    <VPHero kind="members" title="Review applications for your college." body="The server-issued VP membership on this account controls every queue read and decision." />
    <EntryNote tint={c.lavender}>Local emulator only · synthetic accounts and application data · private ID images are not collected.</EntryNote>
    <EntryLink label="Review college applications" tint={c.yellow} onPress={() => navigation.navigate("VPSouls")} />
    <EntryLink label={firebase.busy ? "Signing out…" : "Sign out of local VP account"} disabled={firebase.busy} onPress={() => firebase.signOut().catch(() => undefined)} />
  </VPFrame>;
  const tiles = [
    ["Total Souls", members.length, "VPSouls"],
    [
      "Pending Souls",
      a.data.requests.filter((r) => r.status === "pending").length,
      "VPSouls",
    ],
    ["Topic groups", a.data.zones.length, "VPGroups"],
    [
      "Announcements",
      v.data.announcements.length + a.data.announcements.length,
      "VPAnnouncements",
    ],
    ["Polls", v.data.polls.length + a.data.polls.length, "VPPolls"],
    ["VP seats", `${v.data.vps.length}/3`, "VPManage"],
  ];
  return (
    <VPFrame navigation={navigation} title="HEY VP! YOUR CAMPUS, TODAY">
      <CampusHero />
      <Text style={[s.bold, { marginBottom: 18 }]}>
        {a.data.name || "Your community"} · Vice President control panel
      </Text>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 22,
        }}
      >
        {tiles.map(([label, value, target], i) => (
          <View key={label} style={{ width: "48%" }}>
            <TribeEntrance index={i}>
              <Action
                label={`Open ${label}`}
                onPress={() => navigation.navigate(target)}
                style={[
                  s.card,
                  {
                    backgroundColor: i === 0 ? c.purple : c.white,
                    minHeight: 110,
                    marginBottom: 0,
                  },
                ]}
              >
                <Text style={[s.small, { color: i === 0 ? c.white : c.ink }]}>
                  {label}
                </Text>
                <Text
                  style={{
                    fontFamily: f.display,
                    fontSize: 34,
                    color: i === 0 ? c.white : c.purple,
                  }}
                >
                  {value}
                </Text>
              </Action>
            </TribeEntrance>
          </View>
        ))}
      </View>
      <Heading>QUICK ACTIONS</Heading>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 20,
        }}
      >
        {quick.slice(0, 4).map(([route, label, kind], i) => (
          <View key={route} style={{ width: "48%" }}>
            <VPTile
              label={label}
              kind={kind}
              tint={i % 2 ? c.mint : c.lavender}
              onPress={() => navigation.navigate(route)}
            />
          </View>
        ))}
      </View>
      <EntryLink
        label="View all quick actions"
        onPress={() => navigation.navigate("VPQuick")}
      />
      <Links
        navigation={navigation}
        items={[
          ["VPSouls", "Manage members"],
          ["VPAnnouncements", "Announcements"],
          ["VPPolls", "Community polls"],
          ["VPManage", "Manage VPs"],
          ["VPDNA", "Manage DNA categories"],
          ["BrandHome", "Campus branding"],
          ["CollegeInfo", "College information"],
          ["VPNotifications", "VP notifications"],
          ["VPReports", "View reports"],
          ["AdminMemberPreview", "View as a member"],
        ]}
      />
      <EntryNote>
        Sample campus data and local actions. No online activity or server
        permissions are implied.
      </EntryNote>
    </VPFrame>
  );
}
export function VPSoulsScreen({ navigation }: any) {
  const a = useAdmin(),
    v = useVP(),
    members = useCampusSouls();
  const [view, setView] = useState("Pending"),
    [query, setQuery] = useState("");
  const firebase = useFirebaseSession();
  const [serverQueue, setServerQueue] = useState<PendingCollegeApplication[]>([]);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueError, setQueueError] = useState("");
  const [reviewingUid, setReviewingUid] = useState("");
  const [reviewReason, setReviewReason] = useState("");
  const input = useRef<TextInput>(null);
  const queueLock = useRef(false);
  const decisionLock = useRef(false);
  const loadServerQueue = async () => {
    if (queueLock.current || firebase.mode !== "emulator" || !firebase.membership?.collegeId) return;
    queueLock.current = true;
    setQueueLoading(true);
    setQueueError("");
    try { setServerQueue(await listPendingCollegeApplications(firebase.membership.collegeId)); }
    catch (error) { setQueueError(error instanceof Error ? error.message : "Review queue could not be loaded."); }
    finally { queueLock.current = false; setQueueLoading(false); }
  };
  useEffect(() => {
    if (firebase.mode === "emulator") void loadServerQueue();
    else setServerQueue([]);
  }, [firebase.mode, firebase.membership?.collegeId, firebase.session?.uid]);
  if (firebase.mode === "development") return <VPFrame navigation={navigation} title="COLLEGE REVIEW UNAVAILABLE" backendAuthorized>
    <EntryNote tint={c.lavender}>The cloud college review service is unavailable. No preview applications or approvals are substituted.</EntryNote>
    <EntryLink label="Back to VP dashboard" onPress={() => navigation.navigate("VPDashboard")} />
  </VPFrame>;
  if (firebase.mode === "emulator") return <VPFrame navigation={navigation} title="COLLEGE APPLICATIONS" backendAuthorized>
    <VPHero kind="members" title="Review real local applications." body="The backend checks your server-issued VP role and college scope for every queue read and decision." />
    <EntryNote tint={c.lavender}>Synthetic emulator data only · ID images and phone numbers are not shown to reviewers.</EntryNote>
    {queueError ? <Text accessibilityRole="alert" style={s.error}>{queueError}</Text> : null}
    <EntryLink label={queueLoading ? "Loading applications…" : "Refresh application queue"} disabled={queueLoading || !!reviewingUid} onPress={() => void loadServerQueue()} />
    {!queueLoading && !queueError && !serverQueue.length ? <EntryNote>No pending applications for this college.</EntryNote> : null}
    {serverQueue.map((application) => <View key={application.uid} style={s.card}>
      <Text style={s.bold}>{application.originalName}</Text>
      <Text style={s.small}>Student number: {application.studentNumber}</Text>
      <Text style={s.small}>Course: {application.course}</Text>
      <Text style={s.small}>Verified college email: {application.verifiedCollegeEmail}</Text>
      <EntryField label={`Rejection reason for ${application.originalName}`} value={reviewReason} onChange={setReviewReason} multiline maxLength={200} />
      <EntryLink label={reviewingUid === application.uid ? "Applying decision…" : "Approve application"} tint={c.mint} disabled={queueLoading || !!reviewingUid} onPress={() => void decideServerApplication(application, "approve")} />
      <EntryLink label="Reject application" disabled={queueLoading || !!reviewingUid || reviewReason.trim().length < 5} onPress={() => void decideServerApplication(application, "reject")} />
    </View>)}
    <EntryLink label="Back to VP dashboard" onPress={() => navigation.navigate("VPDashboard")} />
  </VPFrame>;

  async function decideServerApplication(application: PendingCollegeApplication, decision: "approve" | "reject") {
    if (decisionLock.current) return;
    if (decision === "reject" && reviewReason.trim().length < 5) return;
    decisionLock.current = true;
    setReviewingUid(application.uid);
    setQueueError("");
    try {
      await reviewCollegeApplication({ collegeId: application.collegeId, applicantUid: application.uid, decision, ...(decision === "reject" ? { reason: reviewReason.trim() } : {}) });
      await loadServerQueue();
      setReviewReason("");
    } catch (error) { setQueueError(error instanceof Error ? error.message : "The server did not accept this review. Retry the queue."); }
    finally { decisionLock.current = false; setReviewingUid(""); }
  }
  const pending = a.data.requests
    .filter((r) => r.status === "pending")
    .map((r) => souls.find((s) => s.id === r.id)!);
  const candidates =
    view === "Flagged"
      ? []
      : view === "Pending"
        ? pending
        : view === "Approved"
          ? members
          : view === "Rejected"
            ? a.data.requests
                .filter((r) => r.status === "rejected")
                .map((r) => souls.find((s) => s.id === r.id)!)
            : view === "New"
              ? members.filter((m) => m.joinedDays <= 7)
              : view === "Returning"
                ? members.filter((m) => m.joinedDays > 7)
                : [...members, ...pending];
  const found = candidates.filter((m) =>
    (m.name + " " + m.username + " " + m.branch + " " + m.id)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  return (
    <VPFrame
      navigation={navigation}
      title="YOUR CAMPUS SOULS"
      permission="members"
    >
      <VPHero
        kind="members"
        title="Know the people behind the handles."
        body="Original names and public usernames, scoped to this community. All records here are fictional."
      />
      <Choices
        label="Soul filter"
        value={view}
        options={[
          "Pending",
          "All",
          "New",
          "Returning",
          "Approved",
          "Rejected",
          "Flagged",
        ]}
        onChange={setView}
      />
      <EntryField
        label="Search name, username or ID"
        value={query}
        onChange={setQuery}
        inputRef={input}
      />
      {query && (
        <EntryLink
          label="Clear Soul search"
          onPress={() => {
            setQuery("");
            input.current?.focus();
          }}
        />
      )}
      <Text style={[s.small, { marginBottom: 14 }]}>
        {found.length} matching sample Souls
      </Text>
      {found.map((m) => (
        <Action
          key={m.id}
          label={`View Soul ${m.name}`}
          onPress={() => navigation.navigate("VPSoul", { id: m.id })}
          style={s.card}
        >
          <View style={s.row}>
            <Avatar variant={m.variant} size={66} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.bold}>{m.name}</Text>
              <Text style={s.small}>@{m.username}</Text>
              <Text style={s.small}>
                {m.year} · {m.branch}
              </Text>
              <Text style={s.small}>
                {m.id === OWNER
                  ? "Creator · protected"
                  : v.data.vps.includes(m.id)
                    ? "VP"
                    : a.data.requests.find((r) => r.id === m.id)?.status ||
                      "Approved sample"}
              </Text>
            </View>
            <Icon name="arrow" />
          </View>
        </Action>
      ))}
      {!found.length && (
        <EntryNote>
          No matching Souls. Change the filter or clear your search.
        </EntryNote>
      )}
      <Links
        navigation={navigation}
        items={[
          ["VPManage", "Manage VPs"],
          ["VPReports", "Review flagged public content"],
        ]}
      />
    </VPFrame>
  );
}
export function VPSoulScreen({ navigation, route }: any) {
  const a = useAdmin(),
    v = useVP(),
    members = useCampusSouls();
  const m = souls.find((s) => s.id === route.params?.id),
    request = a.data.requests.find((r) => r.id === m?.id);
  const [reason, setReason] = useState(""),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState("");
  if (!m)
    return (
      <VPFrame navigation={navigation} title="SOUL NOT FOUND">
        <EntryLink
          label="Open Souls directory"
          onPress={() => navigation.navigate("VPSouls")}
        />
      </VPFrame>
    );
  const active = members.some((x) => x.id === m.id),
    protectedSeat = v.data.vps.includes(m.id);
  async function decide() {
    if (confirm === "remove") {
      if (
        await v.commit(
          { removed: [...v.data.removed, m!.id] },
          "Removed sample member",
          "members",
        )
      ) {
        setConfirm("");
        navigation.goBack();
      }
      return;
    }
    if (!request || !v.can("verify")) return;
    if (
      await a.save({
        requests: a.data.requests.map((r) =>
          r.id === m!.id
            ? {
                ...r,
                status: confirm as "approved" | "rejected",
                reason: confirm === "rejected" ? reason.trim() : "",
              }
            : r,
        ),
      })
    ) {
      await v.commit({}, `Request ${confirm}: ${m!.username}`, "verify");
      setConfirm("");
      navigation.goBack();
    }
  }
  return (
    <VPFrame
      navigation={navigation}
      title="REVIEW YOUR SOUL"
      permission="members"
    >
      <View style={s.card}>
        <View style={s.row}>
          <Avatar size={94} variant={m.variant} />
          <View style={{ flex: 1, gap: 7 }}>
            <Text style={s.bold}>{m.name}</Text>
            <Text style={s.text}>@{m.username}</Text>
            <Text style={s.small}>
              {m.year} · {m.branch}
            </Text>
          </View>
        </View>
        <Text style={s.small}>
          Community: {a.data.name} · {request?.status || "Approved sample"}
        </Text>
      </View>
      <Heading>PRIVATE IDENTITY · FICTIONAL FIXTURE</Heading>
      <View style={s.card}>
        {[
          ["Original name", m.name],
          ["Username", "@" + m.username],
          ["College ID", "SAMPLE/" + m.id.toUpperCase()],
          ["Phone", "+91 90000 00000 (fictional)"],
          ["Email", m.username + "@example.com"],
        ].map(([k, val]) => (
          <View key={k}>
            <Text style={s.small}>{k}</Text>
            <Text style={[s.bold, { fontSize: 14, marginBottom: 8 }]}>
              {val}
            </Text>
          </View>
        ))}
        <VPSticker kind="shield" size={72} />
        <Text style={s.small}>
          Sample ID review only. Actual private documents require authorized
          signed access.
        </Text>
      </View>
      {request?.reason && (
        <EntryNote>Review reason: {request.reason}</EntryNote>
      )}
      {request?.status === "pending" && (
        <>
          <EntryField
            label="VP rejection reason"
            value={reason}
            onChange={setReason}
            multiline
            maxLength={200}
            error={error}
          />
          <EntryLink
            label="Approve Soul"
            tint={c.mint}
            disabled={!v.can("verify") || a.busy || v.busy}
            onPress={() => setConfirm("approved")}
          />
          <EntryLink
            label="Reject Soul"
            disabled={!v.can("verify") || a.busy || v.busy}
            onPress={() => {
              if (reason.trim().length < 5) {
                setError("Add a clear reason of at least 5 characters.");
                return;
              }
              setError("");
              setConfirm("rejected");
            }}
          />
          {!v.can("verify") && (
            <EntryNote>Your delegated role cannot verify Souls.</EntryNote>
          )}
        </>
      )}
      {active && (
        <>
          <EntryLink
            label={protectedSeat ? "Protected VP member" : "Remove sample Soul"}
            disabled={protectedSeat || !v.can("members")}
            onPress={() => setConfirm("remove")}
          />
          {protectedSeat && (
            <Text style={s.small}>
              The creator cannot be removed. Remove another VP’s delegated seat
              first, then manage their membership.
            </Text>
          )}
        </>
      )}
      <EntryNote>
        Personal messages are outside the VP panel. There is no DM content,
        decryption, search or export action.
      </EntryNote>
      <Sheet
        title={
          confirm === "remove"
            ? "Remove sample Soul?"
            : `Confirm ${confirm} decision?`
        }
        visible={!!confirm}
        onClose={() => setConfirm("")}
      >
        <Text style={s.text}>
          {m.name} ·{" "}
          {confirm === "rejected"
            ? reason
            : "This changes the local sample community only."}
        </Text>
        <PrimaryAction
          tone="admin"
          label="Confirm VP decision"
          disabled={a.busy || v.busy}
          onPress={decide}
        />
        {(a.error || v.error) && (
          <Text role="alert" style={s.error}>
            {a.error || v.error}
          </Text>
        )}
      </Sheet>
    </VPFrame>
  );
}
export function VPManageScreen({ navigation }: any) {
  const v = useVP(),
    members = useCampusSouls();
  const [target, setTarget] = useState("");
  const owner = v.data.actor === OWNER;
  return (
    <VPFrame navigation={navigation} title="YOUR VP TEAM">
      <VPHero
        kind="shield"
        title="Three seats. One permanent creator."
        body="The group creator always keeps the first seat. Only the creator appoints or removes delegated VPs in this preview."
      />
      <View style={[s.card, { backgroundColor: c.lavender }]}>
        <Text style={s.bold}>{v.data.vps.length} of 3 VP seats occupied</Text>
        <Text style={[s.small, { color: c.ink }]}>
          Creator + up to two delegated VPs.
        </Text>
      </View>
      {v.data.vps.map((id) => {
        const m = souls.find((s) => s.id === id)!;
        return (
          <View key={id} style={s.card}>
            <View style={s.row}>
              <Avatar size={55} variant={m.variant} />
              <View style={{ flex: 1 }}>
                <Text style={s.bold}>
                  {id === OWNER ? v.data.displayName : m.name}
                </Text>
                <Text style={s.small}>
                  {id === OWNER
                    ? "Creator · permanent / cannot be removed"
                    : "Delegated VP"}{" "}
                  · @{m.username}
                </Text>
              </View>
            </View>
            <EntryLink
              label={
                id === OWNER
                  ? "Creator seat is permanent"
                  : `Remove VP ${m.name}`
              }
              disabled={id === OWNER || !owner || v.busy}
              onPress={() => setTarget(id)}
            />
          </View>
        );
      })}
      <Heading>APPOINT FROM APPROVED MEMBERS</Heading>
      {members
        .filter((m) => !v.data.vps.includes(m.id))
        .map((m) => (
          <View key={m.id} style={s.card}>
            <Text style={s.bold}>{m.name}</Text>
            <Text style={s.small}>@{m.username}</Text>
            <EntryLink
              label={`Appoint ${m.name} as VP`}
              disabled={!owner || v.data.vps.length === 3 || v.busy}
              onPress={() => setTarget(m.id)}
            />
          </View>
        ))}
      {v.data.vps.length === 3 && (
        <EntryNote>
          All three seats are filled. Remove a delegated VP to free a seat.
        </EntryNote>
      )}
      <Choices
        label="Preview role"
        value={
          v.data.actor === OWNER
            ? "Creator"
            : souls.find((s) => s.id === v.data.actor)!.name
        }
        options={v.data.vps.map((id) =>
          id === OWNER ? "Creator" : souls.find((s) => s.id === id)!.name,
        )}
        onChange={(name) =>
          v.commit(
            {
              actor:
                name === "Creator"
                  ? OWNER
                  : souls.find((s) => s.name === name)!.id,
            },
            "Changed local preview role",
          )
        }
      />
      <EntryNote>
        The role selector simulates UI permissions on this device. It is not a
        sign-in or a production authorization mechanism.
      </EntryNote>
      <EntryLink
        label="Edit delegated VP access"
        disabled={!owner}
        onPress={() => navigation.navigate("VPAccess")}
      />
      <Sheet
        title={
          v.data.vps.includes(target)
            ? "Remove delegated VP?"
            : "Appoint this VP?"
        }
        visible={!!target}
        onClose={() => setTarget("")}
      >
        <Text style={s.text}>
          {souls.find((s) => s.id === target)?.name}.{" "}
          {v.data.vps.includes(target)
            ? "Their VP seat is removed; membership stays."
            : "They occupy one of the three available seats."}
        </Text>
        <PrimaryAction
          tone="admin"
          label="Confirm VP seat change"
          disabled={v.busy}
          onPress={async () => {
            if (
              await v.seat(
                target,
                members.some((m) => m.id === target),
              )
            )
              setTarget("");
          }}
        />
        {v.error && (
          <Text role="alert" style={s.error}>
            {v.error}
          </Text>
        )}
      </Sheet>
    </VPFrame>
  );
}
export function VPAccessScreen({ navigation }: any) {
  const v = useVP();
  const [perms, setPerms] = useState(v.data.permissions),
    [saved, setSaved] = useState(false);
  const guard = useVPDirty(
    navigation,
    !saved && vpPermissions.some((k) => perms[k] !== v.data.permissions[k]),
  );
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  return (
    <VPFrame
      navigation={navigation}
      title="DELEGATED VP ACCESS"
      action={v.data.actor === OWNER ? "Save VP permissions" : undefined}
      onAction={async () => {
        if (
          await v.commit(
            { permissions: perms },
            "Updated delegated VP permissions",
            undefined,
            true,
          )
        )
          setSaved(true);
      }}
    >
      <VPHero
        kind="shield"
        title="The right tools for your VP team."
        body="Defaults apply to both delegated seats. Creator ownership and full creator access cannot be switched off."
      />
      {v.data.actor !== OWNER ? (
        <EntryNote>
          Only the creator can edit delegated VP permissions.
        </EntryNote>
      ) : (
        vpPermissions.map((k) => (
          <VPToggle
            key={k}
            label={`Allow VP ${k}`}
            value={perms[k]}
            onChange={(val) => setPerms((p) => ({ ...p, [k]: val }))}
            disabled={v.busy}
          />
        ))
      )}
      <EntryNote>
        Personal messages are excluded from every role. A server must enforce
        these rules when accounts are connected.
      </EntryNote>
      {guard}
    </VPFrame>
  );
}
export function VPAnnouncementsScreen({ navigation }: any) {
  const v = useVP(),
    a = useAdmin();
  return (
    <VPFrame
      navigation={navigation}
      title="CAMPUS ANNOUNCEMENTS"
      permission="announcements"
      action="Write VP announcement"
      onAction={() => navigation.navigate("VPComposeAnnouncement")}
    >
      <VPHero
        kind="announce"
        title="Good news travels with your tribe."
        body="Create targeted announcements and preview them on the community bulletin."
      />
      {!v.data.announcements.length && !a.data.announcements.length && (
        <EntryNote>Your first announcement starts here.</EntryNote>
      )}
      {v.data.announcements.map((p) => (
        <View key={p.id} style={s.card}>
          <Text style={s.bold}>{p.title}</Text>
          <Text style={s.text}>{p.body}</Text>
          {p.media && (
            <Image
              source={{ uri: p.media }}
              accessibilityLabel="Announcement image"
              style={{ width: "100%", height: 160, resizeMode: "contain" }}
            />
          )}
          <Text style={s.small}>
            {p.audience} · {localDate(p.created)}
          </Text>
        </View>
      ))}
      {a.data.announcements.map((p, i) => (
        <View key={i} style={s.card}>
          <Text style={s.bold}>{p.title}</Text>
          <Text style={s.text}>{p.body}</Text>
          <Text style={s.small}>Earlier local preview</Text>
        </View>
      ))}
    </VPFrame>
  );
}
export function VPComposeAnnouncementScreen({ navigation, route }: any) {
  const v = useVP(),
    a = useAdmin();
  const [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [media, setMedia] = useState(""),
    [audience, setAudience] = useState(
      a.data.zones.includes(route?.params?.audience)
        ? route.params.audience
        : "All Souls",
    ),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false),
    [saved, setSaved] = useState(false),
    [mediaHelp, setMediaHelp] = useState("");
  const input = useRef<TextInput>(null);
  const guard = useVPDirty(navigation, !!(title || body || media) && !saved);
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  async function pick() {
    try {
      const result = await chooseImage({
        mediaTypes: ["images"],
        quality: 0.65,
        base64: true,
      });
      if (result.canceled) return;
      const image = result.assets[0];
      if (!image.base64 || image.base64.length > 1400000) {
        setError("Choose a public image smaller than about 1 MB.");
        return;
      }
      setMedia(
        `data:image/${image.mimeType === "image/png" ? "png" : image.mimeType === "image/webp" ? "webp" : "jpeg"};base64,${image.base64}`,
      );
    } catch (error) {
      setError(imageSelectionError(error, "Could not open photos. Try again."));
    }
  }
  return (
    <VPFrame
      navigation={navigation}
      title="ANNOUNCEMENT CREATOR"
      permission="announcements"
      action="Review VP announcement"
      onAction={() => {
        if (!title.trim() || !body.trim()) {
          setError("Add a title and message.");
          input.current?.focus();
          return;
        }
        if (v.data.announcements.length >= 30) {
          setError("This preview supports 30 announcements.");
          return;
        }
        setError("");
        setConfirm(true);
      }}
    >
      <VPHero
        kind="announce"
        title="Say it to your campus."
        body="Choose the audience, add your message and review before publishing."
      />
      <EntryField
        label="VP announcement title"
        value={title}
        onChange={setTitle}
        maxLength={80}
        inputRef={input}
      />
      <Text style={s.small}>{title.length}/80</Text>
      <EntryField
        label="VP announcement message"
        value={body}
        onChange={setBody}
        multiline
        maxLength={500}
      />
      <Text style={s.small}>{body.length}/500</Text>
      <Choices
        label="Announcement audience"
        value={audience}
        options={["All Souls", ...a.data.zones]}
        onChange={setAudience}
      />
      <Heading>ATTACH MEDIA · OPTIONAL</Heading>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <EntryLink label="Attach announcement image" onPress={pick} />
        {["Video", "GIF"].map((t) => (
          <EntryLink
            key={t}
            label={`Attach ${t}`}
            onPress={() => setMediaHelp(t)}
          />
        ))}
      </View>
      {media && (
        <>
          <Image
            source={{ uri: media }}
            accessibilityLabel="Draft announcement image"
            style={{ height: 160, width: "100%", resizeMode: "contain" }}
          />
          <EntryLink
            label="Remove announcement image"
            onPress={() => setMedia("")}
          />
        </>
      )}
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Sheet
        title="Publish VP announcement?"
        visible={confirm}
        onClose={() => setConfirm(false)}
      >
        <Text style={s.bold}>{title}</Text>
        <Text style={s.text}>{body}</Text>
        <Text style={s.small}>Audience: {audience} · local preview only</Text>
        <PrimaryAction
          tone="admin"
          label="Publish VP announcement"
          disabled={v.busy}
          onPress={async () => {
            if (
              await v.commit(
                {
                  announcements: [
                    {
                      id: `post-${Date.now()}`,
                      title: title.trim(),
                      body: body.trim(),
                      audience,
                      media,
                      created: Date.now(),
                    },
                    ...v.data.announcements,
                  ],
                },
                "Published announcement",
                "announcements",
              )
            ) {
              setConfirm(false);
              setSaved(true);
            }
          }}
        />
        {v.error && (
          <Text role="alert" style={s.error}>
            {v.error}
          </Text>
        )}
      </Sheet>
      <Sheet
        title={`${mediaHelp} attachment`}
        visible={!!mediaHelp}
        onClose={() => setMediaHelp("")}
      >
        <Text style={s.text}>
          {mediaHelp} media needs a storage and playback pipeline. This UI
          preview supports static PNG/JPEG/WebP images; no upload is sent.
        </Text>
      </Sheet>
      {guard}
    </VPFrame>
  );
}
export function VPPollsScreen({ navigation }: any) {
  const v = useVP(),
    a = useAdmin();
  const [close, setClose] = useState("");
  return (
    <VPFrame
      navigation={navigation}
      title="COMMUNITY POLLS"
      permission="polls"
      action="Create VP poll"
      onAction={() => navigation.navigate("VPComposePoll")}
    >
      <VPHero
        kind="poll"
        title="Let the campus weigh in."
        body="Single or multiple choice, topic audience and an explicit closing time."
      />
      {!v.data.polls.length && !a.data.polls.length && (
        <EntryNote>No polls yet. Start a campus question.</EntryNote>
      )}
      {v.data.polls.map((p) => (
        <View key={p.id} style={s.card}>
          <Text style={s.bold}>{p.question}</Text>
          {p.options.map((o) => (
            <Text key={o} style={s.text}>
              ○ {o}
            </Text>
          ))}
          <Text style={s.small}>
            {p.multiple ? "Multiple choice" : "Single choice"} · {p.audience}
          </Text>
          <Text style={s.small}>
            {p.closed || p.ends < Date.now() ? "Closed" : "Open preview"} · ends{" "}
            {localDate(p.ends)} IST
          </Text>
          <EntryLink
            label={`View poll ${p.question}`}
            onPress={() => navigation.navigate("VPPoll", { id: p.id })}
          />
          {!p.closed && (
            <EntryLink
              label={`Close poll ${p.question}`}
              onPress={() => setClose(p.id)}
            />
          )}
        </View>
      ))}
      {a.data.polls.map((p, i) => (
        <View key={i} style={s.card}>
          <Text style={s.bold}>{p.question}</Text>
          <Text style={s.text}>{p.options.join(" / ")}</Text>
          <Text style={s.small}>Earlier local preview</Text>
        </View>
      ))}
      <Sheet
        title="Close this local poll?"
        visible={!!close}
        onClose={() => setClose("")}
      >
        <Text style={s.text}>
          The poll will appear closed in the member preview. No votes are
          collected.
        </Text>
        <PrimaryAction
          tone="admin"
          label="Confirm poll close"
          disabled={v.busy}
          onPress={async () => {
            if (
              await v.commit(
                {
                  polls: v.data.polls.map((p) =>
                    p.id === close ? { ...p, closed: true } : p,
                  ),
                },
                "Closed poll",
                "polls",
              )
            )
              setClose("");
          }}
        />
      </Sheet>
    </VPFrame>
  );
}
export function VPComposePollScreen({ navigation, route }: any) {
  const v = useVP(),
    a = useAdmin();
  const [question, setQuestion] = useState(""),
    [options, setOptions] = useState(["", ""]),
    [type, setType] = useState("Single choice"),
    [audience, setAudience] = useState(
      a.data.zones.includes(route?.params?.audience)
        ? route.params.audience
        : "All Souls",
    ),
    [date, setDate] = useState(""),
    [time, setTime] = useState("18:00"),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false),
    [ends, setEnds] = useState(0),
    [saved, setSaved] = useState(false);
  const input = useRef<TextInput>(null);
  const guard = useVPDirty(
    navigation,
    !!(question || options.some(Boolean) || date) && !saved,
  );
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  function review() {
    const result = new Date(`${date}T${time}:00+05:30`).getTime();
    if (
      !question.trim() ||
      options.some((o) => !o.trim()) ||
      new Set(options.map((o) => o.trim().toLowerCase())).size !==
        options.length ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
      !Number.isFinite(result) ||
      result <= Date.now() ||
      new Date(result + 330 * 60000).toISOString().slice(0, 10) !== date
    ) {
      setError(
        "Add a question, 2–6 different choices, and a valid future date/time in IST.",
      );
      input.current?.focus();
      return;
    }
    if (v.data.polls.length >= 30) {
      setError("This preview supports 30 polls.");
      return;
    }
    setEnds(result);
    setError("");
    setConfirm(true);
  }
  return (
    <VPFrame
      navigation={navigation}
      title="POLL CREATOR"
      permission="polls"
      action="Review VP poll"
      onAction={review}
    >
      <VPHero
        kind="poll"
        title="What does your campus think?"
        body="Make it easy to answer. Add two to six distinct choices."
      />
      <EntryField
        label="VP poll question"
        value={question}
        onChange={setQuestion}
        maxLength={100}
        inputRef={input}
      />
      <Text style={s.small}>{question.length}/100</Text>
      {options.map((o, i) => (
        <View key={i}>
          <EntryField
            label={`VP poll option ${i + 1}`}
            value={o}
            onChange={(text) =>
              setOptions((x) => x.map((a, j) => (j === i ? text : a)))
            }
            maxLength={80}
          />
          {options.length > 2 && (
            <EntryLink
              label={`Remove poll option ${i + 1}`}
              onPress={() => setOptions((x) => x.filter((_, j) => j !== i))}
            />
          )}
        </View>
      ))}
      <EntryLink
        label="Add poll option"
        disabled={options.length >= 6}
        onPress={() => setOptions((x) => [...x, ""])}
      />
      <Choices
        label="Poll type"
        value={type}
        options={["Single choice", "Multiple choice"]}
        onChange={setType}
      />
      <Choices
        label="Poll audience"
        value={audience}
        options={["All Souls", ...a.data.zones]}
        onChange={setAudience}
      />
      <EntryField
        label="Poll closing date (YYYY-MM-DD)"
        value={date}
        onChange={setDate}
        maxLength={10}
      />
      <EntryField
        label="Poll closing time (HH:MM IST)"
        value={time}
        onChange={setTime}
        maxLength={5}
      />
      <EntryLink
        label="Use tomorrow at 18:00 IST"
        onPress={() => {
          setDate(
            new Date(Date.now() + 86400000 + 330 * 60000)
              .toISOString()
              .slice(0, 10),
          );
          setTime("18:00");
        }}
      />
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Sheet
        title="Publish this VP poll?"
        visible={confirm}
        onClose={() => setConfirm(false)}
      >
        <Text style={s.bold}>{question}</Text>
        <Text style={s.text}>{options.join(" / ")}</Text>
        <Text style={s.small}>
          {type} · {audience} · ends {localDate(ends)} IST
        </Text>
        <PrimaryAction
          tone="admin"
          label="Publish VP poll"
          disabled={v.busy}
          onPress={async () => {
            if (
              await v.commit(
                {
                  polls: [
                    {
                      id: `poll-${Date.now()}`,
                      question: question.trim(),
                      options: options.map((o) => o.trim()),
                      multiple: type === "Multiple choice",
                      audience,
                      ends,
                      closed: false,
                      created: Date.now(),
                    },
                    ...v.data.polls,
                  ],
                },
                "Published poll",
                "polls",
              )
            ) {
              setConfirm(false);
              setSaved(true);
            }
          }}
        />
        {v.error && (
          <Text role="alert" style={s.error}>
            {v.error}
          </Text>
        )}
      </Sheet>
      {guard}
    </VPFrame>
  );
}
export function VPPollScreen({ navigation, route }: any) {
  const v = useVP(),
    p = v.data.polls.find((p) => p.id === route.params?.id);
  return (
    <VPFrame navigation={navigation} title="POLL DETAILS" permission="polls">
      {p ? (
        <>
          <VPHero
            kind="poll"
            title={p.question}
            body={`${p.multiple ? "Multiple choice" : "Single choice"} · ${p.audience}`}
          />
          {p.options.map((o) => (
            <View key={o} style={s.card}>
              <Text style={s.bold}>{o}</Text>
              <Text style={s.small}>Votes: not connected</Text>
            </View>
          ))}
          <EntryNote>
            {p.closed ? "Closed" : "Open preview"} · closes {localDate(p.ends)}{" "}
            IST. The backend will enforce closing time and collect votes; this
            UI does neither.
          </EntryNote>
        </>
      ) : (
        <EntryNote>Poll not found. Return to the poll list.</EntryNote>
      )}
      <EntryLink
        label="Return to polls"
        onPress={() => navigation.navigate("VPPolls")}
      />
    </VPFrame>
  );
}
export function VPAnalyticsScreen({ navigation }: any) {
  const v = useVP(),
    a = useAdmin(),
    members = useCampusSouls();
  const [range, setRange] = useState("30D");
  const days = { "7D": 7, "30D": 30, "3M": 90, "1Y": 365 }[range]!;
  const newMembers = members.filter(
    (m) => m.joinedDays <= days && m.id !== OWNER,
  ).length;
  const earlier = members.length - newMembers;
  return (
    <VPFrame
      navigation={navigation}
      title="GROUP ANALYTICS"
      permission="analytics"
    >
      <Choices
        label="Analytics period"
        value={range}
        options={["7D", "30D", "3M", "1Y"]}
        onChange={setRange}
      />
      <View style={[s.card, { backgroundColor: c.lavender }]}>
        <Text style={s.bold}>
          {a.data.zones.length} groups · {members.length} sample members
        </Text>
        <Text style={s.text}>
          {newMembers} joined in this fixture period ·{" "}
          {earlier
            ? Math.round((newMembers / earlier) * 100) + "% fixture growth"
            : "No comparison baseline"}
        </Text>
        <Text style={[s.small, { color: c.ink }]}>
          Membership counts use local approved fixtures. Dates for initial
          members are illustrative.
        </Text>
      </View>
      <Heading>ENGAGEMENT OVERVIEW</Heading>
      <View style={s.card}>
        <EngagementChart
          values={
            range === "7D"
              ? [3, 8, 6, 12, 10, 14, 17]
              : range === "30D"
                ? [6, 9, 15, 12, 22, 17, 28]
                : range === "3M"
                  ? [8, 18, 14, 27, 30, 26, 40]
                  : [10, 18, 31, 25, 39, 48, 55]
          }
        />
        <Text style={s.small}>
          Illustrative chart · sample values, not measured activity.
        </Text>
      </View>
      <Heading>GROUP OVERVIEW</Heading>
      {a.data.zones.slice(0, 6).map((z, i) => (
        <View key={z} style={s.card}>
          <Text style={s.bold}>{z}</Text>
          <Text style={s.small}>
            Illustrative weekly activity: {[12, 9, 15, 7, 18, 11][i]}{" "}
            conversations
          </Text>
          <View style={{ height: 7, backgroundColor: c.line, borderRadius: 4 }}>
            <View
              style={{
                height: 7,
                width: `${[60, 45, 75, 35, 90, 55][i]}%`,
                backgroundColor: c.purple,
                borderRadius: 4,
              }}
            />
          </View>
        </View>
      ))}
      <EntryLink
        label="View detailed report"
        onPress={() => navigation.navigate("VPActivity")}
      />
      <EntryLink
        label="Export community summary"
        onPress={() => navigation.navigate("VPExport")}
      />
    </VPFrame>
  );
}
export function VPGroupsScreen(p: any) {
  return <GMGroupsScreen {...p} />;
}
export function VPGroupScreen(p: any) {
  return (
    <GMDetailScreen
      {...p}
      route={{ ...p.route, params: { id: `topic-${p.route?.params?.index}` } }}
    />
  );
}
export function VPQuickScreen({ navigation }: any) {
  return (
    <VPFrame navigation={navigation} title="QUICK ACTIONS">
      <VPHero
        kind="bolt"
        title="Your campus control center."
        body="A direct route to each VP tool. Every action stays scoped to your own group."
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {[
          ...quick,
          ["VPGroups", "Manage groups", "campus"],
          ["VPExport", "Export community summary", "export"],
          ["VPReports", "View reports", "report"],
        ].map(([route, label, kind], i) => (
          <View style={{ width: "48%" }} key={route}>
            <VPTile
              label={label}
              kind={kind as VPArt}
              tint={i % 3 === 0 ? c.mint : c.lavender}
              onPress={() => navigation.navigate(route)}
            />
          </View>
        ))}
      </View>
    </VPFrame>
  );
}
export function VPSettingsScreen({ navigation }: any) {
  const v = useVP();
  return (
    <VPFrame navigation={navigation} title="VP SETTINGS">
      <VPHero
        kind="shield"
        title={`VP ${v.data.displayName}`}
        body="Manage your identity, community preferences and VP team."
      />
      <Heading>ACCOUNT</Heading>
      <Links
        navigation={navigation}
        items={[
          ["VPProfile", "Profile information"],
          ["VPAccount", "Sign-in & account security"],
          ["VPNotifications", "Notification preferences"],
        ]}
      />
      <Heading>CAMPUS</Heading>
      <Links
        navigation={navigation}
        items={[
          ["BrandHome", "Branding & theme"],
          ["VPAccess", "Access settings"],
          ["VPManage", "Manage VPs"],
          ["VPDNA", "DNA category settings"],
          ["VPActivity", "Activity log"],
          ["VPExport", "Export community summary"],
          ["VPPrivacy", "Privacy & personal messages"],
        ]}
      />
      <Heading>YOUR SESSION</Heading>
      <Links
        navigation={navigation}
        items={[
          ["VPHelp", "VP help & support"],
          ["VPLogout", "Log out of VP preview"],
        ]}
      />
    </VPFrame>
  );
}
export function VPProfileScreen({ navigation }: any) {
  const v = useVP();
  const [name, setName] = useState(v.data.displayName),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const guard = useVPDirty(navigation, name !== v.data.displayName && !saved);
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  return (
    <VPFrame
      navigation={navigation}
      title="VP PROFILE INFORMATION"
      action={v.data.actor === OWNER ? "Save VP display name" : undefined}
      onAction={async () => {
        if (name.trim().length < 2) {
          setError("Enter a display name of at least 2 characters.");
          return;
        }
        if (
          await v.commit(
            { displayName: name.trim() },
            "Updated VP display name",
          )
        )
          setSaved(true);
      }}
    >
      <VPHero
        kind="members"
        title="The person behind the VP badge."
        body="This is the shared creator display name. Only the creator can edit it. Your private onboarding identity stays separate."
      />
      <EntryField
        label="VP display name"
        value={name}
        onChange={setName}
        maxLength={40}
        error={error}
      />
      <Text style={s.text}>
        Role: Vice President ·{" "}
        {v.data.actor === OWNER ? "Permanent creator" : "Delegated preview"}
      </Text>
      {guard}
    </VPFrame>
  );
}
export function VPNotificationsScreen({ navigation }: any) {
  const v = useVP();
  return (
    <VPFrame navigation={navigation} title="VP NOTIFICATIONS">
      <VPHero
        kind="announce"
        title="Choose what reaches your VP desk."
        body="Local preferences only. Push and email delivery are not connected."
      />
      <VPToggle
        label="VP notifications enabled"
        value={v.data.notifications}
        disabled={v.busy}
        onChange={(value) =>
          v.commit(
            { notifications: value },
            "Updated VP notification preference",
          )
        }
      />
      <Heading>LOCAL ACTIVITY</Heading>
      {v.data.audit.slice(0, 5).map((e) => (
        <View style={s.card} key={e.id}>
          <Text style={s.bold}>{e.action}</Text>
          <Text style={s.small}>{localDate(e.time)} IST</Text>
        </View>
      ))}
      {!v.data.audit.length && (
        <EntryNote>
          No local VP actions yet. Review a request or create a community
          update.
        </EntryNote>
      )}
    </VPFrame>
  );
}
export function VPActivityScreen({ navigation }: any) {
  const v = useVP();
  return (
    <VPFrame
      navigation={navigation}
      title="VP ACTIVITY LOG"
      permission="analytics"
    >
      <VPHero
        kind="report"
        title="A clear trail of local decisions."
        body="Latest 100 actions, with actor and IST timestamp. This device log is not a tamper-proof server audit."
      />
      {v.data.audit.map((e) => (
        <View key={e.id} style={s.card}>
          <Text style={s.bold}>{e.action}</Text>
          <Text style={s.small}>
            {souls.find((s) => s.id === e.actor)?.name} · {localDate(e.time)}{" "}
            IST
          </Text>
        </View>
      ))}
      {!v.data.audit.length && (
        <EntryNote>There are no local decisions yet.</EntryNote>
      )}
    </VPFrame>
  );
}
export function VPReportsScreen({ navigation }: any) {
  const v = useVP();
  const [confirm, setConfirm] = useState("");
  return (
    <VPFrame
      navigation={navigation}
      title="PUBLIC CONTENT REPORTS"
      permission="reports"
    >
      <VPHero
        kind="report"
        title="Keep the campus kind."
        body="Review a fictional report about a public room. Personal messages remain outside this panel."
      />
      <View style={s.card}>
        <Text style={s.bold}>Campus Gossip · sample report</Text>
        <Text style={s.text}>
          Reported reason: off-topic repeated public-room posts.
        </Text>
        <Text style={s.small}>Status: {v.data.reportStatus}</Text>
        <Text style={s.small}>
          This fixture contains no private message and triggers no member
          penalty.
        </Text>
        <EntryLink
          label="Mark sample report reviewed"
          disabled={v.data.reportStatus !== "open"}
          onPress={() => setConfirm("reviewed")}
        />
        <EntryLink
          label="Dismiss sample report"
          disabled={v.data.reportStatus !== "open"}
          onPress={() => setConfirm("dismissed")}
        />
      </View>
      <Sheet
        title="Update this sample report?"
        visible={!!confirm}
        onClose={() => setConfirm("")}
      >
        <Text style={s.text}>
          Save the {confirm} state locally. No action is taken against a real
          member.
        </Text>
        <PrimaryAction
          tone="admin"
          label="Confirm report outcome"
          disabled={v.busy}
          onPress={async () => {
            if (
              await v.commit(
                { reportStatus: confirm as "reviewed" | "dismissed" },
                "Updated public-content report",
                "reports",
              )
            )
              setConfirm("");
          }}
        />
      </Sheet>
    </VPFrame>
  );
}
export function VPExportScreen({ navigation }: any) {
  const v = useVP(),
    a = useAdmin(),
    members = useCampusSouls();
  const [confirm, setConfirm] = useState(false),
    [status, setStatus] = useState("");
  async function download() {
    if (!v.can("analytics")) return;
    try {
      const payload = {
        community: { name: a.data.name, handle: a.data.handle },
        counts: {
          members: members.length,
          vps: v.data.vps.length,
          topics: a.data.zones.length,
        },
        announcements: v.data.announcements.map((p) => ({
          title: p.title,
          audience: p.audience,
          created: p.created,
        })),
        polls: v.data.polls.map((p) => ({
          question: p.question,
          audience: p.audience,
          closed: p.closed,
        })),
        dnaCategories: v.data.dna.map((d) => ({
          title: d.title,
          published: d.published,
          archived: d.archived,
        })),
        scope:
          "Local public summary. No identities, contacts, ID images, member answers or personal messages.",
      };
      const json = JSON.stringify(payload, null, 2);
      if (Platform.OS === "web") {
        const url = URL.createObjectURL(
          new Blob([json], { type: "application/json" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = "vibecheck-community-summary.json";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else
        await Share.share({
          message: json,
          title: "VibeCheck community summary",
        });
      setConfirm(false);
      setStatus("Community summary prepared.");
    } catch {
      setStatus("Could not prepare the summary. Try again.");
    }
  }
  return (
    <VPFrame
      navigation={navigation}
      title="EXPORT COMMUNITY SUMMARY"
      permission="analytics"
      action="Review summary export"
      onAction={() => setConfirm(true)}
    >
      <VPHero
        kind="export"
        title="The big picture, ready to review."
        body="Export public community metadata and local counts. This export never includes identity documents or private messages."
      />
      <EntryNote>
        Includes community name, handle, counts, announcement titles, poll
        questions and DNA category titles. Excludes original names, usernames,
        phone, email, IDs, images, member answers and all message content.
      </EntryNote>
      <Text style={s.text} accessibilityLiveRegion="polite">
        {status}
      </Text>
      <Sheet
        title="Download public local summary?"
        visible={confirm}
        onClose={() => setConfirm(false)}
      >
        <Text style={s.text}>
          This file contains public community information and sample counts from
          this device.
        </Text>
        <PrimaryAction
          tone="admin"
          label="Download VP summary"
          onPress={download}
        />
      </Sheet>
    </VPFrame>
  );
}
export function VPPrivacyScreen({ navigation }: any) {
  return (
    <VPFrame navigation={navigation} title="PRIVACY & PERSONAL MESSAGES">
      <VPHero
        kind="shield"
        title="Community authority has a boundary."
        body="VPs manage the group. Personal conversations belong to their participants."
      />
      {[
        [
          "Available to authorized VPs",
          "Original name, username, college verification, membership, public topics, announcements, polls, categories and group-level analytics.",
        ],
        [
          "Unavailable to every VP",
          "Personal message content, encryption keys, DM search, DM exports and administrative decryption. The creator has the same boundary.",
        ],
        [
          "Encryption implementation",
          "End-to-end encryption is a product requirement. This UI does not implement message encryption; the messaging backend, client key handling and device verification need a separate implementation.",
        ],
      ].map(([t, b]) => (
        <View key={t} style={s.card}>
          <Text style={s.bold}>{t}</Text>
          <Text style={s.text}>{b}</Text>
        </View>
      ))}
    </VPFrame>
  );
}
export function VPAccountScreen({ navigation }: any) {
  const auth = useFirebaseSession();
  return (
    <VPFrame navigation={navigation} title="VP ACCOUNT SECURITY">
      <VPHero
        kind="shield"
        title="Your sign-in, kept separate."
        body={auth.session ? `Signed in as ${auth.session.email || "your Google account"}. College membership approval is checked separately.` : "Google authentication and college email verification are separate."}
      />
      <EntryNote>
        Changing a Google password belongs to the Google account. This panel
        does not collect passwords or claim an active account session, MFA or
        encryption state.
      </EntryNote>
      <EntryLink
        label="Read authentication integration guide"
        onPress={() => navigation.navigate("VPHelp")}
      />
      {auth.session && <EntryLink label="Sign out" onPress={() => navigation.navigate("VPLogout")} />}
    </VPFrame>
  );
}
export function VPHelpScreen({ navigation }: any) {
  return (
    <VPFrame navigation={navigation} title="VP GUIDE">
      <VPHero
        kind="campus"
        title="Manage with care."
        body="Review IDs carefully. Use clear rejection reasons. Keep announcements useful and conversations welcoming."
      />
      <EntryNote>
        Creator ownership is permanent. Maximum three VPs includes the creator.
        Only the creator controls delegated seats. Private DMs remain excluded.
        Firebase sign-in and membership checks are prepared, but trusted VP
        actions, identity uploads, analytics and end-to-end encryption are not
        connected in this milestone.
      </EntryNote>
      <EntryLink
        label="Privacy & personal messages"
        onPress={() => navigation.navigate("VPPrivacy")}
      />
      <EntryLink
        label="Open VP settings"
        onPress={() => navigation.navigate("VPSettings")}
      />
    </VPFrame>
  );
}
export function VPLogoutScreen({ navigation }: any) {
  const auth = useFirebaseSession();
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  if (auth.mode !== "preview") {
    return (
      <VPFrame navigation={navigation} title="SIGN OUT, VP">
        <VPHero kind="shield" title="Your community stays here." body="Signing out ends this account session; it does not change your college membership or review status." />
        <PrimaryAction tone="admin" label={auth.busy ? "Signing out…" : "Sign out"} disabled={auth.busy} onPress={() => { setError(""); auth.signOut().catch((e) => setError(e instanceof Error ? e.message : "Sign-out failed. Try again.")); }} />
        {error || auth.error ? <Text accessibilityRole="alert" style={s.error}>{error || auth.error}</Text> : null}
        <EntryLink label="Cancel logout" onPress={() => navigation.goBack()} />
      </VPFrame>
    );
  }
  return (
    <VPFrame
      navigation={navigation}
      title={done ? "VP PREVIEW ENDED" : "SEE YOU SOON, VP"}
    >
      <VPHero
        kind="shield"
        title="Your community stays here."
        body="This ends only the navigation preview. Local group and VP records remain saved."
      />
      {done ? (
        <EntryLink
          label="Resume VP panel"
          onPress={() => navigation.navigate("VPDashboard")}
        />
      ) : (
        <>
          <PrimaryAction
            tone="admin"
            label="End VP navigation preview"
            onPress={() => setDone(true)}
          />
          <EntryLink
            label="Cancel VP logout"
            onPress={() => navigation.goBack()}
          />
        </>
      )}
    </VPFrame>
  );
}
export function VPDNAScreen({ navigation }: any) {
  const v = useVP();
  const [confirm, setConfirm] = useState<DNACategory | null>(null);
  return (
    <VPFrame
      navigation={navigation}
      title="CAMPUS DNA CATEGORIES"
      permission="dna"
      action="Create DNA category"
      onAction={() => navigation.navigate("VPCreateDNA")}
    >
      <VPHero
        kind="dna"
        title="Let your community discover more."
        body="Create optional interest categories with tags and one playful question. Published categories appear in your community DNA web."
      />
      {v.data.dna.map((d) => (
        <View key={d.id} style={s.card}>
          <Text style={s.bold}>{d.title}</Text>
          <Text style={s.text}>{d.description}</Text>
          <Text style={s.small}>
            {d.archived ? "Archived" : d.published ? "Published" : "Draft"} ·{" "}
            {d.tags.length} tags
          </Text>
          <Text style={s.text}>{d.question}</Text>
          <EntryLink
            label={`${d.archived ? "Restore" : d.published ? "Unpublish" : "Publish"} ${d.title}`}
            disabled={v.busy}
            onPress={async () => {
              const next = {
                ...d,
                archived: false,
                published: d.archived ? false : !d.published,
              };
              await v.commit(
                { dna: v.data.dna.map((x) => (x.id === d.id ? next : x)) },
                `${next.published ? "Published" : "Unpublished"} DNA category: ${d.title}`,
                "dna",
              );
            }}
          />
          {!d.archived && (
            <EntryLink
              label={`Archive ${d.title}`}
              onPress={() => setConfirm(d)}
            />
          )}
        </View>
      ))}
      {!v.data.dna.length && (
        <EntryNote>
          No campus categories yet. Start with an interest your community
          shares.
        </EntryNote>
      )}
      <EntryLink
        label="Preview student community DNA"
        onPress={() => navigation.navigate("VPCommunityDNA")}
      />
      <EntryLink
        label="Review member tag requests"
        onPress={() => navigation.navigate("AdminTags")}
      />
      <EntryNote>
        VPs can publish categories; they cannot inspect a member’s personal
        category answers here. Changes do not produce psychological or
        compatibility scores.
      </EntryNote>
      <Sheet
        title="Archive this DNA category?"
        visible={!!confirm}
        onClose={() => setConfirm(null)}
      >
        <Text style={s.text}>
          Remove {confirm?.title} from the student web. You can restore it as a
          draft later.
        </Text>
        <PrimaryAction
          tone="admin"
          label="Confirm category archive"
          disabled={v.busy}
          onPress={async () => {
            if (
              confirm &&
              (await v.commit(
                {
                  dna: v.data.dna.map((d) =>
                    d.id === confirm.id
                      ? { ...d, published: false, archived: true }
                      : d,
                  ),
                },
                "Archived DNA category",
                "dna",
              ))
            )
              setConfirm(null);
          }}
        />
      </Sheet>
    </VPFrame>
  );
}
export function VPCreateDNAScreen({ navigation }: any) {
  const v = useVP();
  const [title, setTitle] = useState(""),
    [description, setDescription] = useState(""),
    [tags, setTags] = useState(""),
    [question, setQuestion] = useState(""),
    [options, setOptions] = useState(["", "", "", ""]),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false),
    [saved, setSaved] = useState(false);
  const guard = useVPDirty(
    navigation,
    !saved &&
      !!(title || description || tags || question || options.some(Boolean)),
  );
  const input = useRef<TextInput>(null);
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  const split = tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  function review() {
    if (
      title.trim().length < 3 ||
      !description.trim() ||
      !question.trim() ||
      split.length < 2 ||
      split.length > 8 ||
      split.some((t) => t.length > 24) ||
      new Set(split.map((t) => t.toLowerCase())).size !== split.length ||
      options.some((o) => !o.trim()) ||
      new Set(options.map((o) => o.trim().toLowerCase())).size !== 4 ||
      v.data.dna.length >= 12 ||
      v.data.dna.some(
        (d) => d.title.toLowerCase() === title.trim().toLowerCase(),
      )
    ) {
      setError(
        "Use a unique title (3–40 characters), description, 2–8 distinct tags (up to 24 characters each), a question and four distinct answers. Maximum 12 categories.",
      );
      input.current?.focus();
      return;
    }
    setError("");
    setConfirm(true);
  }
  async function store(published: boolean) {
    const d: DNACategory = {
      id: `custom-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      tags: split,
      question: question.trim(),
      options: options.map((o) => o.trim()),
      published,
      archived: false,
    };
    if (
      await v.commit(
        { dna: [...v.data.dna, d] },
        published ? "Published new DNA category" : "Saved DNA category draft",
        "dna",
      )
    ) {
      setConfirm(false);
      setSaved(true);
    }
  }
  return (
    <VPFrame
      navigation={navigation}
      title="CREATE A DNA CATEGORY"
      permission="dna"
      action="Review DNA category"
      onAction={review}
    >
      <VPHero
        kind="dna"
        title="A new thread in the campus web."
        body="Keep it light, optional and relevant. Ask about interests without collecting private identity details."
      />
      <EntryField
        label="DNA category title"
        value={title}
        onChange={setTitle}
        maxLength={40}
        inputRef={input}
      />
      <EntryField
        label="DNA category description"
        value={description}
        onChange={setDescription}
        maxLength={160}
        multiline
      />
      <EntryField
        label="DNA tags separated by commas"
        value={tags}
        onChange={setTags}
        maxLength={210}
      />
      <Text style={s.small}>{split.length}/8 tags · 24 characters per tag</Text>
      <EntryField
        label="Community DNA question"
        value={question}
        onChange={setQuestion}
        maxLength={120}
      />
      {options.map((o, i) => (
        <EntryField
          key={i}
          label={`DNA answer ${i + 1}`}
          value={o}
          onChange={(text) =>
            setOptions((x) => x.map((v, j) => (j === i ? text : v)))
          }
          maxLength={80}
        />
      ))}
      <EntryLink
        label="Use campus creativity example"
        onPress={() => {
          setTitle("Campus creativity");
          setDescription(
            "Discover the little things you love making together.",
          );
          setTags("Design, Music, Writing, Photography");
          setQuestion("Your ideal creative break?");
          setOptions([
            "Sketch a new idea",
            "Make a playlist",
            "Write a tiny story",
            "Take a campus photo",
          ]);
        }}
      />
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Sheet
        title="Your new campus DNA category"
        visible={confirm}
        onClose={() => setConfirm(false)}
      >
        <Text style={s.bold}>{title}</Text>
        <Text style={s.text}>{split.join(" · ")}</Text>
        <Text style={s.text}>{question}</Text>
        <PrimaryAction
          tone="admin"
          label="Publish DNA category"
          disabled={v.busy}
          onPress={() => store(true)}
        />
        <EntryLink
          label="Save DNA category draft"
          disabled={v.busy}
          onPress={() => store(false)}
        />
        {v.error && (
          <Text role="alert" style={s.error}>
            {v.error}
          </Text>
        )}
      </Sheet>
      {guard}
    </VPFrame>
  );
}
export function VPCommunityDNAScreen({ navigation }: any) {
  const v = useVP(),
    e = useOnboarding();
  const categories = v.data.dna.filter((d) => d.published && !d.archived);
  return (
    <VPFrame navigation={navigation} title="YOUR COMMUNITY DNA" publicView>
      <VPHero
        kind="dna"
        title="A few more sides of you."
        body="Optional categories published by your campus VPs. Your selections stay on this device; the VP panel does not show your answers."
      />
      {e.data.customCollege && e.data.collegeId === "created" ? (
        <>
          <DNACard
            owner="community"
            size={250}
            worlds={categories.map((d, i) => ({
              id: d.id,
              title: d.title,
              color: [c.lavender, c.mint, c.yellow][i % 3],
            }))}
            onSelect={(id) =>
              navigation.navigate("VPCommunityCategory", { id })
            }
          />
          {!categories.length && (
            <EntryNote>
              Your community hasn’t published a DNA category yet.
            </EntryNote>
          )}
        </>
      ) : (
        <EntryNote>
          Join the creator’s sample community to see its categories. Another
          college’s categories are not shown here.
        </EntryNote>
      )}
    </VPFrame>
  );
}
export function VPCommunityCategoryScreen({ navigation, route }: any) {
  const v = useVP(),
    e = useOnboarding(),
    student = useCommunityDNA();
  const d = v.data.dna.find(
    (d) => d.id === route.params?.id && d.published && !d.archived,
  );
  const savedChoice = student.data[route.params?.id];
  const [tags, setTags] = useState(savedChoice?.tags || []),
    [answer, setAnswer] = useState<number | null>(savedChoice?.answer ?? null),
    [saved, setSaved] = useState(false);
  const guard = useVPDirty(
    navigation,
    !saved &&
      (JSON.stringify(tags) !== JSON.stringify(savedChoice?.tags || []) ||
        answer !== (savedChoice?.answer ?? null)),
  );
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  return (
    <VPFrame
      navigation={navigation}
      title={d?.title || "CATEGORY UNAVAILABLE"}
      publicView
      action={
        d && e.data.customCollege && e.data.collegeId === "created"
          ? "Save my community DNA"
          : undefined
      }
      onAction={async () => {
        if (d && !student.busy && (await student.save(d, { tags, answer })))
          setSaved(true);
      }}
    >
      {d && e.data.customCollege && e.data.collegeId === "created" ? (
        <>
          <VPHero kind="dna" title={d.title} body={d.description} />
          <Heading>YOUR INTERESTS · OPTIONAL</Heading>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 20,
            }}
          >
            {d.tags.map((t) => (
              <Action
                key={t}
                label={`Community DNA tag ${t}`}
                selected={tags.includes(t)}
                onPress={() =>
                  setTags((x) =>
                    x.includes(t) ? x.filter((v) => v !== t) : [...x, t],
                  )
                }
                style={[
                  s.chip,
                  {
                    minHeight: 48,
                    justifyContent: "center",
                    backgroundColor: tags.includes(t) ? c.lavender : c.white,
                  },
                ]}
              >
                <Text style={s.bold}>
                  {tags.includes(t) ? "✓ " : ""}
                  {t}
                </Text>
              </Action>
            ))}
          </View>
          <Heading>{d.question}</Heading>
          {d.options.map((o, i) => (
            <EntryLink
              key={o}
              label={`DNA choice: ${o}${answer === i ? " · selected" : ""}`}
              tint={answer === i ? c.lavender : c.white}
              onPress={() => setAnswer(i)}
            />
          ))}
          <EntryLink
            label="Clear my community DNA selections"
            onPress={() => {
              setTags([]);
              setAnswer(null);
            }}
          />
          <EntryNote>
            There is no right answer or personality score. These choices are
            separate from verification and VP management.
          </EntryNote>
          {student.error && (
            <Text role="alert" style={s.error}>
              {student.error}
            </Text>
          )}
        </>
      ) : (
        <EntryNote>
          This category is unpublished, archived or belongs to another
          community. Go back to your community DNA.
        </EntryNote>
      )}
      {guard}
    </VPFrame>
  );
}
