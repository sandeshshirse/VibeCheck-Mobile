import { useSettings } from "../../settings/state/Settings";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RelationshipAction as RequestAction } from "../../../shared/components/RelationshipAction";
import { Frame } from "../../dna/screens/LabScreens";
import {
  Action,
  PrimaryAction,
  Heading,
  CircleButton,
  Sheet,
} from "../../../shared/components/Primitives";
import { Icon, StudentAvatar } from "../../../shared/components/Artwork";
import { DNACard } from "../../../shared/components/DNACard";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
import { navigateStudentRoute } from "../../../navigation/studentRoutes.cjs";
import { categories } from "../../dna/data/lab";
import { initialProfile } from "../../profile/data/profile";
import { myCollege, students, Student } from "../data/students";
import { useConnections } from "../../connections/state/Connections";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
import { getDiscoverStudent, listDiscoverStudents, type DiscoverStudent } from "../../../services/firebase/discoveryService";
import { readConnectionSharedDNA, type SharedConnectionAnswer } from "../../../services/firebase/dnaService";
function useMyTags() {
  const [tags, setTags] = useState(initialProfile.tags);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      AsyncStorage.getItem("vibecheck.profile-preview.v1")
        .then((raw) => {
          if (raw && alive) {
            try {
              const p = JSON.parse(raw);
              if (
                Array.isArray(p.tags) &&
                p.tags.every((t: unknown) => typeof t === "string")
              )
                setTags(p.tags);
            } catch {}
          }
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );
  return tags;
}
function SharedTags({ student, tags }: { student: Student; tags: string[] }) {
  const shared = student.tags.filter((t) => tags.includes(t));
  return (
    <View>
      <Text style={s.kicker}>
        {shared.length
          ? `${shared.length} SHARED INTEREST${shared.length > 1 ? "S" : ""}`
          : "SOMETHING NEW TO EXPLORE"}
      </Text>
      <View style={s.wrap}>
        {(shared.length ? shared : student.tags.slice(0, 2)).map((tag) => (
          <View
            key={tag}
            style={[s.tag, shared.length > 0 && { backgroundColor: c.yellow }]}
          >
            <Text style={s.small}>{tag}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
function PreviewDiscoverScreen({ navigation }: any) {
  const [query, setQuery] = useState(""),
    [college, setCollege] = useState(false),
    [world, setWorld] = useState("all");
  const tags = useMyTags();
  const { notice, pending } = useConnections();
  const { prefs } = useSettings();
  const results = students.filter(
    (student) =>
      !prefs.blocked.includes(student.id) &&
      (!college || student.college === myCollege) &&
      (world === "all" || student.worlds.includes(world)) &&
      `${student.name} ${student.college} ${student.tags.join(" ")} ${student.line}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const clear = () => {
    setQuery("");
    setCollege(false);
    setWorld("all");
  };
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / DISCOVER"
      title={"YOUR PEOPLE.\nYOUR KIND OF WEIRD."}
      subtitle="A familiar vibe. A new favourite person."
    >
      <View style={s.preview}>
        <Icon name="spark" size={18} />
        <Text style={s.small}>
          Sample people · requests stay on this device
        </Text>
      </View>
      <View style={s.search}>
        <Icon name="search" size={21} />
        <TextInput
          accessibilityLabel="Search students"
          value={query}
          onChangeText={setQuery}
          placeholder="A name, college or shared obsession…"
          placeholderTextColor={c.muted}
          style={s.input}
        />
        {query && (
          <CircleButton
            icon="close"
            label="Clear student search"
            onPress={() => setQuery("")}
          />
        )}
      </View>
      <View style={s.filters}>
        <Filter
          label="All colleges"
          selected={!college}
          onPress={() => setCollege(false)}
        />
        <Filter
          label="My college"
          selected={college}
          onPress={() => setCollege(true)}
        />
      </View>
      <View style={s.wrap}>
        <Filter
          label="All vibes"
          selected={world === "all"}
          onPress={() => setWorld("all")}
        />
        {categories.map((cat) => (
          <Filter
            key={cat.id}
            label={cat.title}
            selected={world === cat.id}
            onPress={() => setWorld(cat.id)}
          />
        ))}
      </View>
      <View style={s.row}>
        <Text accessibilityLiveRegion="polite" style={s.kicker}>
          {results.length} SAMPLE {results.length === 1 ? "PERSON" : "PEOPLE"}{" "}
          TO EXPLORE
        </Text>
        <Action
          label="View pending requests"
          onPress={() => navigation.navigate("Requests", { view: "sent" })}
          style={s.requestCount}
        >
          <Text style={s.small}>{pending.length} pending →</Text>
        </Action>
      </View>
      {notice && <Text style={s.error}>{notice}</Text>}
      <View style={s.stack}>
        {results.map((student) => (
          <View key={student.id} style={s.student}>
            <Action
              label={`View ${student.name}'s profile`}
              onPress={() => navigation.navigate("Student", { id: student.id })}
              style={s.identity}
            >
              <StudentAvatar variant={student.avatar} size={70} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{student.name}</Text>
                <Text style={s.small}>{student.college}</Text>
                <Text style={s.subtle}>{student.year}</Text>
              </View>
              <Icon name="arrow" size={18} />
            </Action>
            <Text style={s.line}>{student.line}</Text>
            <SharedTags student={student} tags={tags} />
            <View style={s.dna}>
              <View style={s.row}>
                <Text style={s.kicker}>
                  A LITTLE WEB OF {student.name.split(" ")[0].toUpperCase()}
                </Text>
                <Icon name="dna" size={18} />
              </View>
              <DNACard
                owner={student.name}
                size={240}
                seed={student.avatar + 1}
                worlds={student.worlds.map((id, i) => ({
                  ...categories.find((cat) => cat.id === id)!,
                  level: i === 0 ? 2 : 1,
                }))}
              />
            </View>
            <RequestAction student={student} navigation={navigation} />
            <Action
              label={`Explore ${student.name}'s full profile`}
              onPress={() => navigation.navigate("Student", { id: student.id })}
              style={s.full}
            >
              <Text style={s.small}>Take a closer look →</Text>
            </Action>
          </View>
        ))}
      </View>
      {results.length === 0 && (
        <View style={s.empty}>
          <Icon name="search" size={38} />
          <Text style={s.name}>Your people might be one filter away.</Text>
          <Text style={s.body}>
            Try another interest or browse all four sample profiles.
          </Text>
          <PrimaryAction label="Reset filters" onPress={clear} />
        </View>
      )}
      <Text style={s.footnote}>
        A playful starting point for friendship. Shared tags are compared with
        your Profile interests; they aren’t a compatibility score.
      </Text>
    </Frame>
  );
}
function Filter({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Action
      label={label}
      selected={selected}
      onPress={onPress}
      style={[s.filter, selected && s.active]}
    >
      <Text style={s.small}>{label}</Text>
    </Action>
  );
}
function PreviewStudentScreen({ navigation, route }: any) {
  const student = students.find((s) => s.id === route.params?.id);
  const tags = useMyTags();
  const { mutual } = useConnections();
  if (!student)
    return (
      <Frame navigation={navigation} title="PERSON NOT FOUND.">
        <Text style={s.body}>
          This sample profile isn’t available. Go back to Discover.
        </Text>
      </Frame>
    );
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / PEOPLE"
      title={"SOMEONE\nWORTH A HELLO."}
      footer={<RequestAction student={student} navigation={navigation} />}
    >
      <View style={s.hero}>
        <StudentAvatar variant={student.avatar} size={124} />
        <Text accessibilityRole="header" style={s.heroName}>
          {student.name}
        </Text>
        <Text style={s.body}>{student.college}</Text>
        <Text style={s.small}>{student.year} · Sample profile</Text>
        <Text style={s.line}>{student.line}</Text>
      </View>
      <View style={s.quote}>
        <Icon name="star" size={24} />
        <Text style={[s.name, { flex: 1 }]}>{student.quote}</Text>
      </View>
      <Heading>The little things</Heading>
      <Text style={[s.body, { marginTop: 12, marginBottom: 22 }]}>
        {student.bio}
      </Text>
      <SharedTags student={student} tags={tags} />
      <View style={[s.dna, { marginTop: 18 }]}>
        <Heading>Their vibe DNA</Heading>
        <DNACard
          owner={student.name}
          size={280}
          seed={student.avatar + 1}
          worlds={student.worlds.map((id, i) => ({
            ...categories.find((cat) => cat.id === id)!,
            level: i === 0 ? 2 : 1,
          }))}
        />
      </View>
      <Heading>Current obsessions</Heading>
      <View style={s.wrap}>
        {student.tags.map((tag) => (
          <View key={tag} style={s.tag}>
            <Text style={s.small}>{tag}</Text>
          </View>
        ))}
      </View>
      <View style={s.boundary}>
        <Icon name="tribes" size={27} />
        <Text style={s.medium}>
          {mutual.includes(student.id)
            ? "You’re mutuals in this preview."
            : "Friend rounds come after a mutual hello."}
        </Text>
        {mutual.includes(student.id) && (
          <PrimaryAction
            label={`Explore a round with ${student.name.split(" ")[0]}`}
            onPress={() =>
              navigation.navigate("FriendRound", { id: student.id })
            }
          />
        )}
        <Text style={s.body}>
          The 10-question friend test is a later feature. A pending request
          doesn’t unlock it.
        </Text>
      </View>
      <Text style={s.footnote}>
        This is a fictional sample profile for reviewing the design. Request
        actions are local previews.
      </Text>
      <PrimaryAction
        label="Explore the Vibe Duel setup"
        onPress={() => navigateStudentRoute(navigation, "DuelStart")}
      />
      <Text style={s.footnote}>
        This opens the shared Duel flow; it does not send an invitation.
      </Text>
    </Frame>
  );
}

function ConnectedStudentCard({ student, navigation }: { student: DiscoverStudent; navigation: any }) {
  return (
    <View testID="connected-student-card" style={s.student}>
      <Action
        label={`View ${student.displayName}'s profile`}
        onPress={() => navigation.navigate("Student", { id: student.uid })}
        style={s.identity}
      >
        <StudentAvatar variant={student.avatar.replace("preset-", "") as any} size={70} />
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{student.displayName}</Text>
          <Text style={s.small}>@{student.username}</Text>
          <Text style={s.subtle}>{student.bio}</Text>
        </View>
        <Icon name="arrow" size={18} />
      </Action>
      <RequestAction student={student} navigation={navigation} />
    </View>
  );
}

function ConnectedDiscoverScreen({ navigation }: any) {
  const auth = useFirebaseSession();
  const [query, setQuery] = useState("");
  const [students, setStudents] = useState<DiscoverStudent[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(0);
  const busy = useRef(false);
  const collegeId = auth.selectedCollegeId;
  const load = useCallback(async (append = false) => {
    if (!collegeId || busy.current) return;
    busy.current = true;
    const id = ++request.current;
    setError("");
    append ? setLoadingMore(true) : setLoading(true);
    try {
      const page = await listDiscoverStudents(collegeId, append ? cursor ?? undefined : undefined);
      if (id !== request.current) return;
      setStudents((old) => {
        const combined = append ? [...old, ...page.students] : page.students;
        return Array.from(new Map(combined.map((student) => [student.uid, student])).values());
      });
      setCursor(page.nextCursor);
    } catch (cause) {
      if (id === request.current) setError(cause instanceof Error ? cause.message : "Could not load students. Retry.");
    } finally {
      busy.current = false;
      if (id === request.current) { setLoading(false); setLoadingMore(false); }
    }
  }, [collegeId, cursor]);
  useFocusEffect(useCallback(() => {
    request.current += 1;
    busy.current = false;
    setStudents([]); setCursor(null); setLoading(true); setError("");
    void load(false);
    return () => { request.current += 1; };
  }, [collegeId]));
  const visible = students.filter((student) => `${student.displayName} ${student.username} ${student.bio}`.toLowerCase().includes(query.trim().toLowerCase()));
  if (auth.mode === "development") return <Frame navigation={navigation} brand="VIBECHECK / DISCOVER" title="DISCOVER ISN’T AVAILABLE YET."><Text style={s.body}>The trusted Discover service is not deployed for this environment. Sample people are unavailable here.</Text></Frame>;
  return <Frame navigation={navigation} brand="VIBECHECK / DISCOVER" title={"YOUR PEOPLE.\nYOUR KIND OF WEIRD."} subtitle="Search students loaded from your college directory.">
    <View style={s.search}><Icon name="search" size={21} /><TextInput accessibilityLabel="Search loaded students" value={query} onChangeText={setQuery} placeholder="Search loaded students…" placeholderTextColor={c.muted} style={s.input} /></View>
    <Action label="View connection requests" onPress={() => navigation.navigate("Requests")} style={s.requestCount}><Icon name="heart" size={17} /><Text style={s.small}>Connection requests</Text><Icon name="arrow" size={17} /></Action>
    <Text style={s.kicker}>{loading ? "LOADING STUDENTS…" : `${visible.length} LOADED STUDENT${visible.length === 1 ? "" : "S"}`}</Text>
    {error ? <View style={s.empty}><Text style={s.body}>{error}</Text><PrimaryAction label="Retry" onPress={() => void load(false)} /></View> : null}
    {!loading && !error && visible.length === 0 ? <View style={s.empty}><Text style={s.name}>No students to show yet.</Text><Text style={s.body}>{query ? "No loaded students match that search." : "Your college directory is empty or profiles are unavailable."}</Text></View> : null}
    <View style={s.stack}>{visible.map((student) => <ConnectedStudentCard key={student.uid} student={student} navigation={navigation} />)}</View>
    {cursor && !error ? <PrimaryAction label={loadingMore ? "Loading…" : "Load more"} onPress={() => void load(true)} /> : null}
    <Text style={s.footnote}>Only public display name, username and bio are shown. Search covers the students loaded on this screen.</Text>
  </Frame>;
}

function ConnectedStudentScreen({ navigation, route }: any) {
  const auth = useFirebaseSession();
  const { mutual, blockStudent } = useConnections();
  const [student, setStudent] = useState<DiscoverStudent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [blockBusy, setBlockBusy] = useState(false);
  const [blockError, setBlockError] = useState("");
  const request = useRef(0);
  const uid = route.params?.id;
  useFocusEffect(useCallback(() => {
    let active = true; const id = ++request.current;
    setStudent(null); setError(""); setLoading(true);
    if (!auth.selectedCollegeId || typeof uid !== "string") { setError("This student profile is unavailable."); setLoading(false); return () => { active = false; }; }
    getDiscoverStudent(auth.selectedCollegeId, uid).then((value) => { if (active && id === request.current) setStudent(value); }).catch((cause) => { if (active && id === request.current) setError(cause instanceof Error ? cause.message : "This student profile is unavailable."); }).finally(() => { if (active && id === request.current) setLoading(false); });
    return () => { active = false; request.current += 1; };
  }, [auth.selectedCollegeId, uid]));
  return <Frame navigation={navigation} brand="VIBECHECK / PEOPLE" title={loading ? "LOADING PROFILE…" : student ? "SOMEONE\nWORTH A HELLO." : "PROFILE UNAVAILABLE."} footer={student ? <RequestAction student={student} navigation={navigation} /> : undefined}>
    {loading ? <ActivityIndicator color={c.ink} /> : student ? <View style={s.hero}><StudentAvatar variant={student.avatar.replace("preset-", "") as any} size={124} /><Text accessibilityRole="header" style={s.heroName}>{student.displayName}</Text><Text style={s.body}>@{student.username}</Text><Text style={s.line}>{student.bio}</Text><Text style={s.footnote}>Only public profile fields are shown here. Chat, matching scores and private answers are unavailable.</Text>{mutual.includes(student.uid) && <PrimaryAction label={`View answers ${student.displayName} shared with accepted connections`} onPress={() => navigation.navigate("SharedAnswers", { ownerUid: student.uid, ownerName: student.displayName })} />}<PrimaryAction label={`Block ${student.displayName}`} onPress={() => { setBlockError(""); setConfirmBlock(true); }} /></View> : <View style={s.empty}><Text style={s.body}>{error || "This student profile is unavailable."}</Text><PrimaryAction label="Retry" onPress={() => navigation.replace("Student", { id: uid })} /></View>}
    <Sheet visible={confirmBlock} title="Block this student?" onClose={() => !blockBusy && setConfirmBlock(false)}>
      <Text style={s.body}>They will be hidden from Discover and future shared-answer reads will stop. Any existing request or connection will be removed. They will not be told who blocked them. You can unblock them in Profile settings; unblocking does not restore a connection or answer sharing.</Text>
      {blockError ? <Text accessibilityRole="alert" style={s.body}>{blockError}</Text> : null}
      <PrimaryAction label="Keep student unblocked" disabled={blockBusy} onPress={() => setConfirmBlock(false)} />
      <PrimaryAction label={blockError ? "Retry block" : "Confirm block"} disabled={blockBusy} onPress={async () => { if (typeof uid !== "string") return; setBlockBusy(true); setBlockError(""); try { await blockStudent(uid); setConfirmBlock(false); navigation.goBack(); } catch (cause) { setBlockError(cause instanceof Error ? cause.message : "Could not block this student. Retry."); } finally { setBlockBusy(false); } }} />
    </Sheet>
  </Frame>;
}

export function SharedAnswersScreen({ navigation, route }: any) {
  const auth = useFirebaseSession();
  const ownerUid = route.params?.ownerUid;
  const ownerName = typeof route.params?.ownerName === "string" ? route.params.ownerName : "This student";
  const scope = `${auth.mode}:${auth.session?.uid ?? ""}:${auth.membership?.collegeId ?? ""}:${auth.phase}:${auth.membership?.role ?? ""}:${ownerUid ?? ""}`;
  const [answers, setAnswers] = useState<SharedConnectionAnswer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const load = useCallback(async (quiet = false) => {
    const requestId = ++generation.current;
    if (auth.mode !== "emulator" || auth.phase !== "approved" || auth.membership?.status !== "approved" || auth.membership.role !== "student" || !auth.selectedCollegeId || typeof ownerUid !== "string") {
      setAnswers([]);
      setError("Shared answers are unavailable outside approved local student access.");
      setLoading(false);
      return;
    }
    if (!quiet) setLoading(true);
    setError("");
    try {
      const result = await readConnectionSharedDNA(auth.selectedCollegeId, ownerUid);
      if (requestId === generation.current) setAnswers(result);
    } catch (cause) {
      if (requestId === generation.current) {
        setAnswers([]);
        setError(cause instanceof Error ? cause.message : "Shared answers could not load. Retry.");
      }
    } finally {
      if (requestId === generation.current) setLoading(false);
    }
  }, [auth.mode, auth.phase, auth.membership?.status, auth.membership?.role, auth.selectedCollegeId, ownerUid, scope]);
  useFocusEffect(useCallback(() => {
    let active = true;
    setAnswers([]);
    setError("");
    setLoading(true);
    void load();
    const timer = setInterval(() => { if (active) void load(true); }, 15000);
    return () => {
      active = false;
      clearInterval(timer);
      generation.current += 1;
      setAnswers([]);
    };
  }, [load]));
  return <Frame navigation={navigation} brand="VIBECHECK / PEOPLE" title={`${ownerName.toUpperCase()} / SHARED ANSWERS`} subtitle="Only answers they deliberately shared with current accepted connections.">
    <View style={s.preview}><Icon name="heart" size={18} /><Text style={s.small}>ACCEPTED CONNECTIONS · EXPLICITLY SHARED ANSWERS</Text></View>
    {loading ? <View style={s.empty}><ActivityIndicator color={c.purple} /><Text accessibilityLiveRegion="polite" style={s.body}>Checking current connection access…</Text></View> : null}
    {error ? <View style={s.empty}><Text accessibilityRole="alert" style={s.body}>{error}</Text>{auth.mode === "emulator" && <PrimaryAction label="Retry shared answers" onPress={() => void load()} />}</View> : null}
    {!loading && !error && answers.length === 0 ? <View style={s.empty}><Text style={s.name}>No answers shared with connections.</Text><Text style={s.body}>They may not have shared an answer, or their sharing may have changed.</Text></View> : null}
    {!loading && !error && answers.map((answer) => <View key={answer.questionId} style={s.student}>
      <Text style={s.kicker}>{answer.categoryTitle.toUpperCase()} · SHARED WITH ACCEPTED CONNECTIONS</Text>
      <Text style={s.name}>{answer.prompt}</Text>
      {answer.answerLines.map((line, index) => <Text key={`${answer.questionId}:${index}`} style={s.body}>{line}</Text>)}
    </View>)}
    <Text style={s.footnote}>Access is checked again while this screen is open. Content already seen or copied cannot be remotely erased.</Text>
  </Frame>;
}

export function DiscoverScreen(props: any) {
  const { mode } = useFirebaseSession();
  return mode === "preview" ? <PreviewDiscoverScreen {...props} /> : <ConnectedDiscoverScreen {...props} />;
}

export function StudentScreen(props: any) {
  const { mode } = useFirebaseSession();
  return mode === "preview" ? <PreviewStudentScreen {...props} /> : <ConnectedStudentScreen {...props} />;
}
const s = StyleSheet.create({
  preview: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 12,
    backgroundColor: c.yellow,
    padding: 12,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    marginBottom: 20,
  },
  search: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 15,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: c.white,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    fontFamily: f.body,
    fontSize: 13,
    color: c.ink,
    minHeight: 50,
  },
  filters: { flexDirection: "row", gap: 9 },
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 13,
    marginBottom: 16,
  },
  filter: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 30,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: "center",
    backgroundColor: c.paper,
  },
  active: {
    backgroundColor: c.yellow,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  kicker: {
    fontFamily: f.bold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: c.ink,
    lineHeight: 17,
  },
  requestCount: { minHeight: 44, justifyContent: "center" },
  student: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    padding: 18,
    backgroundColor: c.paper,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 76,
  },
  name: { fontFamily: f.display, fontSize: 24, lineHeight: 30, color: c.ink },
  small: { fontFamily: f.body, fontSize: 12, lineHeight: 18, color: c.ink },
  subtle: { fontFamily: f.body, fontSize: 11, lineHeight: 17, color: c.muted },
  line: {
    fontFamily: f.medium,
    fontSize: 14,
    lineHeight: 21,
    color: c.ink,
    marginVertical: 14,
  },
  body: { fontFamily: f.body, fontSize: 14, lineHeight: 22, color: c.ink },
  medium: { fontFamily: f.bold, fontSize: 13, lineHeight: 20, color: c.ink },
  dna: {
    backgroundColor: c.lavender,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 18,
    padding: 14,
    marginBottom: 18,
  },
  request: {
    backgroundColor: c.yellow,
    minHeight: 50,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 14,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    justifyContent: "space-between",
  },
  stack: { gap: 22, marginTop: 12 },
  tag: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: c.mint,
  },
  full: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  error: { fontFamily: f.medium, fontSize: 12, lineHeight: 19, color: c.error },
  empty: {
    padding: 22,
    gap: 18,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 22,
    backgroundColor: c.mint,
    marginVertical: 20,
  },
  footnote: {
    fontFamily: f.body,
    fontSize: 11,
    lineHeight: 18,
    color: c.muted,
    marginTop: 24,
  },
  hero: { alignItems: "center", gap: 8, marginBottom: 10 },
  heroName: { fontFamily: f.display, fontSize: 36, color: c.ink },
  quote: {
    backgroundColor: c.yellow,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.ink,
    flexDirection: "row",
    gap: 15,
    alignItems: "center",
    marginVertical: 20,
  },
  boundary: {
    padding: 20,
    gap: 14,
    backgroundColor: c.mint,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.ink,
  },
  pending: {
    padding: 18,
    gap: 15,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 18,
  },
});
