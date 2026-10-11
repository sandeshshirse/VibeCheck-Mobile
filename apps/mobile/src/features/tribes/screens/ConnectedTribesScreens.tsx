import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Frame } from "../../dna/screens/LabScreens";
import { Action, Heading, PrimaryAction, Sheet } from "../../../shared/components/Primitives";
import { TribeDoodle } from "../../../shared/components/TribeArtwork";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
import {
  archiveTribe,
  createTribe,
  getTribe,
  joinTribe,
  leaveTribe,
  listMyTribes,
  listTribes,
  type TribeSummary,
} from "../../../services/firebase/tribesService";
import { TribeId, tribes as configuredTribes } from "../data/tribes";

const categories: TribeId[] = ["travel", "movies", "study", "gossip", "coding", "sports"];

function ServiceUnavailable({ navigation, development = false }: { navigation: any; development?: boolean }) {
  return <Frame navigation={navigation} brand="VIBECHECK / TRIBES" title="TRIBES AREN’T CONNECTED YET." subtitle="Your student access remains protected.">
    <View style={styles.card}>
      <Text style={styles.body}>{development
        ? "The trusted Tribe service is not deployed in this environment. Sample rooms and memberships are not substituted."
        : "This account is not currently eligible to browse college Tribes."}</Text>
    </View>
  </Frame>;
}

export function ConnectedTribesScreen({ navigation }: any) {
  const auth = useFirebaseSession();
  const [rows, setRows] = useState<TribeSummary[]>([]);
  const [mine, setMine] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const request = useRef(0);
  const collegeId = auth.selectedCollegeId;
  const scope = `${auth.mode}|${auth.session?.uid ?? ""}|${collegeId ?? ""}|${auth.phase}|${auth.membership?.role ?? ""}`;
  const activeScope = useRef(scope);
  const eligible = auth.mode === "emulator" && auth.phase === "approved" && auth.membership?.role === "student" && !!collegeId;
  useEffect(() => {
    if (activeScope.current === scope) return;
    activeScope.current = scope;
    request.current += 1;
    setRows([]); setMine(false); setQuery(""); setBusy(false); setError(""); setLoaded(false);
  }, [scope]);
  const load = useCallback(async () => {
    const current = ++request.current;
    if (!eligible || !collegeId) { setRows([]); setBusy(false); setError("Approved student access with completed onboarding is required."); setLoaded(true); return; }
    setBusy(true); setError("");
    try {
      const result = mine ? await listMyTribes(collegeId) : await listTribes(collegeId);
      if (current === request.current) { setRows(result); setLoaded(true); }
    } catch (cause) {
      if (current === request.current) { setRows([]); setError(cause instanceof Error ? cause.message : "Tribes could not load. Retry."); setLoaded(true); }
    } finally { if (current === request.current) setBusy(false); }
  }, [collegeId, eligible, mine, auth.session?.uid]);
  useFocusEffect(useCallback(() => { void load(); return () => { request.current += 1; }; }, [load]));
  if (auth.mode === "development" || auth.mode === "error") return <ServiceUnavailable navigation={navigation} development />;
  if (!eligible) return <ServiceUnavailable navigation={navigation} />;
  const visible = rows.filter((row) => `${row.name} ${row.description} ${row.category}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <Frame navigation={navigation} brand="VIBECHECK / TRIBES" title="FIND YOUR PEOPLE.\nMAKE A LITTLE ROOM." subtitle="Open topic spaces for your college. Conversations are not connected yet." footer={<PrimaryAction label="Create a Tribe" onPress={() => navigation.navigate("TribeCreate")} />}>
    <View style={[styles.hero, { backgroundColor: c.lavender }]}>
      <TribeDoodle id="gossip" size={78} />
      <View style={{ flex: 1, gap: 5 }}><Text style={styles.title}>The group chat, with a purpose.</Text><Text style={styles.body}>Find a topic. Join when it feels right.</Text></View>
    </View>
    <View style={styles.notice}><Text style={styles.kicker}>LOCAL BACKEND PREVIEW</Text><Text style={styles.small}>Tribe membership is server-backed here. Messages and plans are unavailable and no sample conversations are shown.</Text></View>
    <TextInput accessibilityLabel="Search college Tribes" value={query} onChangeText={setQuery} placeholder="Search Tribes" placeholderTextColor={c.muted} style={styles.input} />
    <View style={styles.row}>
      <Action label="Browse all Tribes" selected={!mine} onPress={() => setMine(false)} style={[styles.filter, !mine && { backgroundColor: c.yellow }]}><Text style={styles.small}>All Tribes</Text></Action>
      <Action label="Show my joined Tribes" selected={mine} onPress={() => setMine(true)} style={[styles.filter, mine && { backgroundColor: c.yellow }]}><Text style={styles.small}>My Tribes</Text></Action>
    </View>
    <Heading aside={`${visible.length} shown`}>{mine ? "Your campus circles" : "Pick your kind of chaos"}</Heading>
    {busy && !loaded ? <ActivityIndicator accessibilityLabel="Loading college Tribes" color={c.purple} /> : null}
    {error ? <View style={styles.card}><Text accessibilityRole="alert" style={styles.error}>{error}</Text><PrimaryAction label="Retry Tribes" onPress={() => void load()} /></View> : null}
    {!busy && !error && visible.length === 0 ? <View style={styles.card}><Text style={styles.title}>{loaded ? (mine ? "You haven’t joined a Tribe yet." : "No Tribes here yet.") : "Loading Tribes…"}</Text><Text style={styles.body}>{mine ? "Browse your college’s open spaces and join one when you’re ready." : "Create a topic space for your campus, or try another search."}</Text>{mine ? <PrimaryAction label="Browse all Tribes" onPress={() => setMine(false)} /> : null}</View> : null}
    {!busy && visible.map((row) => <Action key={row.id} label={`Open ${row.name} Tribe`} onPress={() => navigation.navigate("TribeDetail", { id: row.id })} style={[styles.tribeCard, { backgroundColor: configuredTribes.find((item) => item.id === row.artwork)?.color ?? c.mint }]}>
      <TribeDoodle id={row.artwork as TribeId} size={62} />
      <View style={{ flex: 1, gap: 4 }}><Text style={styles.title}>{row.name}</Text><Text style={styles.small} numberOfLines={2}>{row.description}</Text><Text style={styles.kicker}>{row.memberCount} {row.memberCount === 1 ? "MEMBER" : "MEMBERS"}{row.isMember ? " · JOINED" : ""}</Text></View>
    </Action>)}
  </Frame>;
}

export function ConnectedTribeCreateScreen({ navigation }: any) {
  const auth = useFirebaseSession();
  const collegeId = auth.selectedCollegeId;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TribeId>("travel");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [createdId, setCreatedId] = useState("");
  const key = useRef(`${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 16)}`);
  const scope = `${auth.mode}|${auth.session?.uid ?? ""}|${collegeId ?? ""}|${auth.phase}|${auth.membership?.role ?? ""}`;
  const activeScope = useRef(scope);
  useEffect(() => {
    if (activeScope.current === scope) return;
    activeScope.current = scope;
    key.current = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 16)}`;
    setName(""); setDescription(""); setCategory("travel"); setBusy(false); setError(""); setCreatedId("");
  }, [scope]);
  if (auth.mode !== "emulator") return <ServiceUnavailable navigation={navigation} development={auth.mode === "development" || auth.mode === "error"} />;
  if (auth.phase !== "approved" || auth.membership?.role !== "student" || !collegeId) return <ServiceUnavailable navigation={navigation} />;
  return <Frame navigation={navigation} brand="VIBECHECK / NEW TRIBE" title="START A CAMPUS CIRCLE." subtitle="You’ll own this Tribe, not a college VP role." keyboard>
    <View style={styles.notice}><Text style={styles.small}>Open to eligible students in your college. Messages are not connected yet.</Text></View>
    <TextInput accessibilityLabel="Tribe name" value={name} onChangeText={setName} maxLength={48} placeholder="Name your Tribe" placeholderTextColor={c.muted} style={styles.input} />
    <Text style={styles.small}>{name.trim().length}/48 characters</Text>
    <TextInput accessibilityLabel="Tribe description" value={description} onChangeText={setDescription} maxLength={240} multiline placeholder="What brings people together?" placeholderTextColor={c.muted} style={[styles.input, { minHeight: 110, textAlignVertical: "top" }]} />
    <Text style={styles.small}>{description.trim().length}/240 characters</Text>
    <Heading>Choose a topic</Heading>
    {categories.map((item) => <Action key={item} label={`Choose ${configuredTribes.find((t) => t.id === item)?.title ?? item}`} selected={category === item} onPress={() => setCategory(item)} style={[styles.filter, category === item && { backgroundColor: c.yellow }]}><View style={styles.row}><TribeDoodle id={item} size={34} /><Text style={styles.body}>{configuredTribes.find((t) => t.id === item)?.title ?? item}</Text></View></Action>)}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {createdId ? <PrimaryAction label="Open your Tribe" onPress={() => navigation.replace("TribeDetail", { id: createdId })} /> : null}
    <PrimaryAction label={busy ? "Creating Tribe…" : error ? "Retry create Tribe" : "Create Tribe"} disabled={busy} onPress={async () => {
      if (busy) return;
      const actionScope = activeScope.current;
      setBusy(true); setError("");
      try { const result = await createTribe({ collegeId, name, description, category, artwork: category, idempotencyKey: key.current }); if (actionScope === activeScope.current) setCreatedId(result.tribe.id); }
      catch (cause) { if (actionScope === activeScope.current) setError(cause instanceof Error ? cause.message : "Could not create this Tribe. Retry."); }
      finally { if (actionScope === activeScope.current) setBusy(false); }
    }} />
  </Frame>;
}

export function ConnectedTribeDetailScreen({ navigation, route }: any) {
  const auth = useFirebaseSession();
  const collegeId = auth.selectedCollegeId;
  const id = route.params?.id;
  const [tribe, setTribe] = useState<TribeSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState("");
  const [failedAction, setFailedAction] = useState<"join" | "leave" | "archive" | null>(null);
  const [confirmation, setConfirmation] = useState<"leave" | "archive" | null>(null);
  const request = useRef(0);
  const scope = `${auth.mode}|${auth.session?.uid ?? ""}|${collegeId ?? ""}|${auth.phase}|${auth.membership?.role ?? ""}|${String(id ?? "")}`;
  const activeScope = useRef(scope);
  const eligible = auth.mode === "emulator" && auth.phase === "approved" && auth.membership?.role === "student" && !!collegeId;
  useEffect(() => {
    if (activeScope.current === scope) return;
    activeScope.current = scope;
    request.current += 1;
    setTribe(null); setBusy(false); setActionBusy(false); setError(""); setFailedAction(null); setConfirmation(null);
  }, [scope]);
  const load = useCallback(async () => {
    const current = ++request.current;
    if (!eligible || !collegeId || typeof id !== "string") { setTribe(null); setBusy(false); setError("Approved student access with completed onboarding is required."); return; }
    setBusy(true); setError(""); setFailedAction(null); setTribe(null);
    try { const result = await getTribe(collegeId, id); if (current === request.current) setTribe(result); }
    catch (cause) { if (current === request.current) { setError(cause instanceof Error ? cause.message : "This Tribe is unavailable. Retry."); setFailedAction(null); } }
    finally { if (current === request.current) setBusy(false); }
  }, [collegeId, eligible, id, auth.session?.uid]);
  useFocusEffect(useCallback(() => { void load(); return () => { request.current += 1; }; }, [load]));
  if (auth.mode !== "emulator") return <ServiceUnavailable navigation={navigation} development={auth.mode === "development" || auth.mode === "error"} />;
  if (!eligible) return <ServiceUnavailable navigation={navigation} />;
  const category = tribe?.artwork as TribeId | undefined;
  return <Frame navigation={navigation} brand="VIBECHECK / TRIBE" title={busy ? "LOADING TRIBE…" : tribe?.name.toUpperCase() ?? "TRIBE UNAVAILABLE."} subtitle={tribe ? `${tribe.category.toUpperCase()} · ${tribe.status.toUpperCase()}` : "College-scoped open community"}>
    {busy ? <ActivityIndicator accessibilityLabel="Loading Tribe details" color={c.purple} /> : null}
    {error ? <View style={styles.card}><Text accessibilityRole="alert" style={styles.error}>{error}</Text><PrimaryAction label={failedAction ? `Retry ${failedAction} Tribe` : "Retry Tribe details"} onPress={() => failedAction ? void mutate(failedAction) : void load()} /></View> : null}
    {tribe ? <>
      <View style={[styles.hero, { backgroundColor: configuredTribes.find((x) => x.id === category)?.color ?? c.mint }]}><TribeDoodle id={category ?? "travel"} size={76} /><View style={{ flex: 1 }}><Text style={styles.title}>{tribe.name}</Text><Text style={styles.body}>{tribe.description}</Text></View></View>
      <View style={styles.card}><Text style={styles.kicker}>{tribe.memberCount} ELIGIBLE {tribe.memberCount === 1 ? "MEMBER" : "MEMBERS"}</Text><Text style={styles.small}>{tribe.isOwner ? "You own this Tribe." : tribe.isMember ? "You’re a member of this Tribe." : "Open to approved students at your college."}</Text><Text style={styles.small}>Membership does not grant college VP permissions. Blocking does not remove someone from a shared Tribe.</Text></View>
      <View style={styles.notice}><Text style={styles.kicker}>CONVERSATIONS UNAVAILABLE</Text><Text style={styles.small}>Messages and plans are not connected in this build. No preview conversations are shown here.</Text></View>
      {tribe.status === "active" && !tribe.isMember ? <PrimaryAction label={actionBusy ? "Joining…" : "Join this Tribe"} disabled={actionBusy} onPress={() => void mutate("join")} /> : null}
      {tribe.isMember && !(tribe.isOwner && tribe.status === "active") ? <PrimaryAction label="Leave this Tribe" onPress={() => setConfirmation("leave")} disabled={actionBusy} /> : null}
      {tribe.isOwner && tribe.status === "active" ? <PrimaryAction label="Archive this Tribe" onPress={() => setConfirmation("archive")} disabled={actionBusy} /> : null}
    </> : null}
    <Sheet visible={confirmation !== null} title={confirmation === "archive" ? "Archive this Tribe?" : "Leave this Tribe?"} onClose={() => !actionBusy && setConfirmation(null)}>
      <Text style={styles.body}>{confirmation === "archive" ? "This removes the Tribe from browsing and prevents new members from joining. Existing members can leave. This action cannot be undone." : "You will leave this Tribe. You can browse and join again while it is active."}</Text>
      <PrimaryAction label="Cancel" disabled={actionBusy} onPress={() => setConfirmation(null)} />
      <PrimaryAction label={error ? "Retry action" : confirmation === "archive" ? "Confirm archive" : "Confirm leave"} disabled={actionBusy} onPress={() => void mutate(confirmation ?? "leave")} />
    </Sheet>
  </Frame>;

  async function mutate(action: "join" | "leave" | "archive") {
    if (!collegeId || typeof id !== "string" || actionBusy) return;
    const actionScope = activeScope.current;
    setActionBusy(true); setError(""); setFailedAction(null);
    try {
      if (action === "join") await joinTribe(collegeId, id);
      else if (action === "leave") await leaveTribe(collegeId, id);
      else await archiveTribe(collegeId, id);
      if (actionScope !== activeScope.current) return;
      setConfirmation(null);
      await load();
    } catch (cause) { if (actionScope === activeScope.current) { setFailedAction(action); setError(cause instanceof Error ? cause.message : "The Tribe action failed. Retry."); } }
    finally { if (actionScope === activeScope.current) setActionBusy(false); }
  }
}

const styles = {
  hero: { flexDirection: "row" as const, alignItems: "center" as const, gap: 14, padding: 16, borderRadius: 22, borderWidth: 1.5, borderColor: c.ink, marginBottom: 18 },
  notice: { padding: 14, gap: 6, borderWidth: 1, borderColor: c.ink, borderRadius: 16, backgroundColor: c.yellow, marginBottom: 16 },
  card: { padding: 17, gap: 10, borderWidth: 1, borderColor: c.ink, borderRadius: 18, backgroundColor: c.paper, marginBottom: 16 },
  tribeCard: { flexDirection: "row" as const, alignItems: "center" as const, gap: 12, padding: 14, borderWidth: 1.5, borderColor: c.ink, borderRadius: 20, marginBottom: 14 },
  row: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  filter: { flex: 1, minHeight: 48, justifyContent: "center" as const, alignItems: "center" as const, borderWidth: 1, borderColor: c.ink, borderRadius: 13, padding: 12, marginBottom: 14 },
  input: { minHeight: 50, borderWidth: 1.5, borderColor: c.ink, borderRadius: 14, backgroundColor: c.white, paddingHorizontal: 14, fontFamily: f.body, fontSize: 16, color: c.ink, marginBottom: 10 },
  title: { color: c.ink, fontFamily: f.display, fontSize: 21 },
  body: { color: c.ink, fontFamily: f.body, fontSize: 15, lineHeight: 22 },
  small: { color: c.ink, fontFamily: f.body, fontSize: 13, lineHeight: 19 },
  kicker: { color: c.ink, fontFamily: f.display, fontSize: 12, letterSpacing: 0.7 },
  error: { color: c.purple, fontFamily: f.body, fontSize: 15, lineHeight: 22 },
};
