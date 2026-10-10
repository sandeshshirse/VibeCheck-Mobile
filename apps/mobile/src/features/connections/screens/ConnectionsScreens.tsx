import React, { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  ActivityIndicator,
  View,
  Text,
  TextInput,
  StyleSheet,
} from "react-native";
import { Frame } from "../../dna/screens/LabScreens";
import {
  Action,
  PrimaryAction,
  Heading,
  Sheet,
  CircleButton,
} from "../../../shared/components/Primitives";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Avatar,
  Icon,
  StudentAvatar,
} from "../../../shared/components/Artwork";
import { RelationshipAction } from "../../../shared/components/RelationshipAction";
import { DNACard } from "../../../shared/components/DNACard";
import { useConnections } from "../state/Connections";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
import type { ConnectionSummary } from "../../../services/firebase/connectionsService";
import { students, myCollege } from "../../discovery/data/students";
import { categories } from "../../dna/data/lab";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
function PreviewNote() {
  return (
    <View style={s.preview}>
      <Icon name="spark" size={19} />
      <Text style={[s.small, { flex: 1 }]}>
        Fictional people · connections stay on this device
      </Text>
    </View>
  );
}
function FriendsLink({ navigation }: { navigation: any }) {
  const { mutual } = useConnections();
  return (
    <Action
      label="View mutual friends"
      onPress={() => navigation.navigate("Friends")}
      style={s.footer}
    >
      <Icon name="tribes" size={22} />
      <Text style={s.medium}>My mutuals · {mutual.length}</Text>
      <Icon name="arrow" size={20} />
    </Action>
  );
}
function ConnectedRelationshipCard({ relationship, navigation }: { relationship: ConnectionSummary; navigation: any }) {
  const { student } = relationship;
  return (
    <View style={s.card}>
      <Action label={`View ${student.displayName}'s profile`} onPress={() => navigation.navigate("Student", { id: student.uid })} style={s.identity}>
        <StudentAvatar variant={student.avatar.replace("preset-", "") as any} size={72} />
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{student.displayName}</Text>
          <Text style={s.small}>@{student.username}</Text>
          <Text style={s.body}>{student.bio}</Text>
        </View>
        <Icon name="arrow" size={18} />
      </Action>
      <RelationshipAction student={student} navigation={navigation} />
    </View>
  );
}
export function RequestsScreen({ navigation, route }: any) {
  const auth = useFirebaseSession();
  const { incoming, pending, mutual, ready, notice, error: serviceError, unavailable, remote, reload, restoreIncoming } =
    useConnections();
  const [view, setView] = useState<"incoming" | "sent">(
    route.params?.view === "sent" ? "sent" : "incoming",
  );
  const [feedback, setFeedback] = useState(""),
    [declined, setDeclined] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const ids = view === "incoming" ? incoming : pending;
  const remoteRows = remote.filter((item) => item.direction === (view === "incoming" ? "incoming" : "outgoing"));
  useFocusEffect(useCallback(() => {
    if (auth.mode === "emulator") void reload();
  }, [auth.mode, reload]));
  const undo = async () => {
    if (!declined || busy) return;
    setBusy(true);
    setError("");
    try {
      await restoreIncoming(declined);
      setDeclined(null);
      setFeedback("Sample request restored.");
    } catch {
      setError("Could not undo. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  if (unavailable) return <Frame navigation={navigation} brand="VIBECHECK / REQUESTS" title="CONNECTIONS ARE NOT AVAILABLE."><View style={s.empty}><Text style={s.body}>{serviceError}</Text></View></Frame>;
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / REQUESTS"
      title={"A HELLO,\nA LITTLE POSSIBILITY."}
      subtitle="Good friendships start somewhere."
      footer={<FriendsLink navigation={navigation} />}
    >
      {auth.mode === "preview" ? <PreviewNote /> : null}
      {unavailable ? <View style={s.empty}><Text style={s.body}>{serviceError}</Text></View> : null}
      <View style={s.controls}>
        <Toggle
          label={`Incoming requests · ${incoming.length}`}
          accessibilityLabel="Incoming requests"
          selected={view === "incoming"}
          onPress={() => setView("incoming")}
        />
        <Toggle
          label={`Sent requests · ${pending.length}`}
          accessibilityLabel="Sent requests"
          selected={view === "sent"}
          onPress={() => setView("sent")}
        />
      </View>
      {notice && <Text style={s.error}>{notice}</Text>}
      {feedback && (
        <View style={s.feedback}>
          <Icon name="check" size={22} />
          <View style={{ flex: 1 }}>
            <Text accessibilityLiveRegion="polite" style={s.medium}>
              {feedback}
            </Text>
            {declined ? (
              <Action
                label="Undo declined request"
                disabled={busy}
                onPress={undo}
                style={s.link}
              >
                <Text style={s.medium}>
                  {busy ? "Restoring…" : "Undo decline ↩"}
                </Text>
              </Action>
            ) : (
              mutual.length > 0 && (
                <Action
                  label="See my new mutuals"
                  onPress={() => navigation.navigate("Friends")}
                  style={s.link}
                >
                  <Text style={s.medium}>See my mutuals →</Text>
                </Action>
              )
            )}
          </View>
        </View>
      )}
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {serviceError && !unavailable ? <View style={{ gap: 8 }}><Text accessibilityRole="alert" style={s.error}>{serviceError}</Text><PrimaryAction label="Retry connections" onPress={() => void reload()} /></View> : null}
      <Text style={s.kicker}>
        {view === "incoming" ? "IN YOUR INBOX" : "WAITING FOR A HELLO BACK"}
      </Text>
      {!ready ? (
        <ActivityIndicator
          accessibilityLabel={auth.mode === "emulator" ? "Loading connections" : "Loading connection previews"}
          color={c.purple}
        />
      ) : auth.mode === "emulator" ? remoteRows.length ? (
        <View style={s.stack}>{remoteRows.map((relationship) => <ConnectedRelationshipCard key={relationship.otherUid} relationship={relationship} navigation={navigation} />)}</View>
      ) : (
        <View style={s.empty}><Icon name={view === "incoming" ? "spark" : "heart"} size={44} /><Text style={s.name}>{view === "incoming" ? "Inbox clear. Your pace, always." : "No requests waiting."}</Text><Text style={s.body}>{view === "incoming" ? "New connection requests from eligible students will appear here." : "Requests you send will stay here until they are answered or cancelled."}</Text><PrimaryAction label="Discover students" onPress={() => navigation.popTo("Discover")} /></View>
      ) : ids.length ? (
        <View style={s.stack}>
          {students
            .filter((student) => ids.includes(student.id))
            .map((student) => (
              <View key={student.id} style={s.card}>
                <Action
                  label={`View ${student.name}'s profile`}
                  onPress={() =>
                    navigation.navigate("Student", { id: student.id })
                  }
                  style={s.identity}
                >
                  <StudentAvatar variant={student.avatar} size={72} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{student.name}</Text>
                    <Text style={s.small}>{student.college}</Text>
                    <Text style={s.small}>{student.year}</Text>
                  </View>
                  <Icon name="arrow" size={18} />
                </Action>
                <Text style={s.body}>{student.line}</Text>
                <View style={s.wrap}>
                  {student.tags.slice(0, 3).map((tag) => (
                    <View style={s.tag} key={tag}>
                      <Text style={s.small}>{tag}</Text>
                    </View>
                  ))}
                </View>
                <RelationshipAction
                  student={student}
                  navigation={navigation}
                  onDecision={(accept) => {
                    setFeedback(
                      accept
                        ? `${student.name.split(" ")[0]} is now your mutual friend in this preview.`
                        : "Sample request declined.",
                    );
                    setDeclined(accept ? null : student.id);
                  }}
                />
              </View>
            ))}
        </View>
      ) : (
        <View style={s.empty}>
          <Icon name={view === "incoming" ? "spark" : "heart"} size={44} />
          <Text style={s.name}>
            {view === "incoming"
              ? "Inbox clear. Your pace, always."
              : "Your next friendship starts with hello."}
          </Text>
          <Text style={s.body}>
            {view === "incoming"
              ? "No more sample incoming requests. Your accepted people are in My mutuals."
              : "Explore a sample profile and try sending a request."}
          </Text>
          <PrimaryAction
            label={
              view === "incoming" ? "See my mutual friends" : "Find my people"
            }
            onPress={() =>
              view === "incoming"
                ? navigation.navigate("Friends")
                : navigation.popTo("Discover")
            }
          />
        </View>
      )}
      <View style={s.soft}>
        <Icon name="heart" size={25} />
        <Text style={s.medium}>
          A hello is an invitation. Not an obligation.
        </Text>
        <Text style={s.body}>
          Accept when it feels right. Declining a sample request doesn’t reveal
          a reason or notify anyone.
        </Text>
      </View>
      <Text style={s.caption}>
        {auth.mode === "preview" ? "Only fictional incoming requests are seeded here. They stay on this device; no live request is sent." : "Requests are limited to approved students with completed onboarding in your college. No notifications or messaging are sent."}
      </Text>
    </Frame>
  );
}
function Toggle({
  label,
  accessibilityLabel,
  selected,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Action
      stretch
      label={accessibilityLabel || label}
      selected={selected}
      onPress={onPress}
      style={[
        s.toggle,
        selected && { backgroundColor: c.yellow, borderWidth: 2 },
      ]}
    >
      <Text style={s.small}>{label}</Text>
    </Action>
  );
}
export function FriendsScreen({ navigation }: any) {
  const auth = useFirebaseSession();
  const { mutual, remote, ready, notice, error: serviceError, unavailable, reload, removeFriend } = useConnections();
  const [query, setQuery] = useState(""),
    [college, setCollege] = useState(false),
    [remove, setRemove] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [feedback, setFeedback] = useState("");
  const list = auth.mode === "preview" ? students.filter(
    (student) =>
      mutual.includes(student.id) &&
      (!college || student.college === myCollege) &&
      `${student.name} ${student.tags.join(" ")}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  ) : [];
  const remoteList = remote.filter((item) => item.direction === "accepted" && `${item.student.displayName} ${item.student.username} ${item.student.bio}`.toLowerCase().includes(query.trim().toLowerCase()));
  useFocusEffect(useCallback(() => {
    if (auth.mode === "emulator") void reload();
  }, [auth.mode, reload]));
  const selected = students.find((student) => student.id === remove);
  const selectedRemote = remote.find((item) => item.otherUid === remove)?.student;
  const confirm = async () => {
    if (!remove || busy) return;
    setBusy(true);
    setError("");
    try {
      await removeFriend(remove);
      setFeedback(auth.mode === "preview" ? "Friend removed from this local preview." : "Connection removed.");
      setRemove(null);
    } catch {
      setError("Could not remove this friend. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  if (unavailable) return <Frame navigation={navigation} brand="VIBECHECK / MUTUALS" title="CONNECTIONS ARE NOT AVAILABLE."><View style={s.empty}><Text style={s.body}>{serviceError}</Text></View></Frame>;
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / MUTUALS"
      title={"YOUR LITTLE\nUNIVERSE."}
      subtitle="A small circle. Plenty of good chaos."
      footer={
        <PrimaryAction
          label="Explore more people"
          onPress={() => navigation.popTo("Discover")}
        />
      }
    >
      {auth.mode === "preview" ? <PreviewNote /> : null}
      <View style={s.counter}>
        <View style={s.badge}>
          <Icon name="tribes" size={30} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>
            {auth.mode === "emulator" ? `${remoteList.length} accepted connection${remoteList.length === 1 ? "" : "s"}` : `${mutual.length} mutual ${mutual.length === 1 ? "friend" : "friends"}`}
          </Text>
          <Text style={s.small}>{auth.mode === "preview" ? "Accepted connections in this preview." : "Accepted connections in your college."}</Text>
        </View>
        <Icon name="star" size={29} />
      </View>
      <View style={s.search}>
        <Icon name="search" size={21} />
        <TextInput
          accessibilityLabel={auth.mode === "emulator" ? "Search connections" : "Search mutual friends"}
          value={query}
          onChangeText={setQuery}
          placeholder={auth.mode === "emulator" ? "Find a connection…" : "Find a friend or a shared obsession…"}
          placeholderTextColor={c.muted}
          style={s.input}
        />
        {query && (
          <CircleButton
            icon="close"
            label={auth.mode === "emulator" ? "Clear connection search" : "Clear mutual friend search"}
            onPress={() => setQuery("")}
          />
        )}
      </View>
      {auth.mode === "preview" ? <View style={s.controls}>
        <Toggle
          label="All my mutuals"
          selected={!college}
          onPress={() => setCollege(false)}
        />
        <Toggle
          label="My college only"
          selected={college}
          onPress={() => setCollege(true)}
        />
      </View> : null}
      {notice && <Text style={s.error}>{notice}</Text>}
      {serviceError ? <View style={{ gap: 8 }}><Text accessibilityRole="alert" style={s.error}>{serviceError}</Text>{!unavailable ? <PrimaryAction label="Retry connections" onPress={() => void reload()} /> : null}</View> : null}
      {feedback && (
        <Text accessibilityLiveRegion="polite" style={s.medium}>
          {feedback}
        </Text>
      )}
      {!ready ? (
        <ActivityIndicator
          color={c.purple}
          accessibilityLabel="Loading mutual friends"
        />
      ) : auth.mode === "emulator" ? remoteList.length ? (
        <View style={s.stack}>{remoteList.map((relationship) => (
          <View style={s.card} key={relationship.otherUid}>
            <Action label={`View ${relationship.student.displayName}'s profile`} onPress={() => navigation.navigate("Student", { id: relationship.student.uid })} style={s.identity}>
              <StudentAvatar variant={relationship.student.avatar.replace("preset-", "") as any} size={76} />
              <View style={{ flex: 1 }}><Text style={s.name}>{relationship.student.displayName}</Text><Text style={s.small}>@{relationship.student.username}</Text><Text style={s.body}>{relationship.student.bio}</Text><Text style={s.kicker}>ACCEPTED CONNECTION</Text></View>
              <Icon name="check" size={20} />
            </Action>
            <Action label={`Remove ${relationship.student.displayName} as a connection`} onPress={() => { setRemove(relationship.otherUid); setError(""); }} style={s.link}><Text style={s.small}>Manage this connection</Text></Action>
          </View>
        ))}</View>
      ) : (
        <View style={s.empty}><Icon name="tribes" size={48} /><Text style={s.name}>Your circle starts with a hello.</Text><Text style={s.body}>Accept a request from an eligible student to see connections here.</Text><PrimaryAction label="See incoming requests" onPress={() => navigation.navigate("Requests", { view: "incoming" })} /></View>
      ) : list.length ? (
        <View style={s.stack}>
          {list.map((student) => (
            <View style={s.card} key={student.id}>
              <Action
                label={`View ${student.name}'s profile`}
                onPress={() =>
                  navigation.navigate("Student", { id: student.id })
                }
                style={s.identity}
              >
                <StudentAvatar variant={student.avatar} size={76} />
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{student.name}</Text>
                  <Text style={s.small}>{student.college}</Text>
                  <Text style={s.kicker}>MUTUAL · LOCAL PREVIEW</Text>
                </View>
                <Icon name="check" size={20} />
              </Action>
              <Text style={s.body}>{student.line}</Text>
              <View style={s.web}>
                <DNACard
                  owner={student.name}
                  size={210}
                  seed={student.avatar + 1}
                  worlds={student.worlds.map((id) =>
                    categories.find((cat) => cat.id === id)!,
                  )}
                />
              </View>
              <PrimaryAction
                label={`Explore a round with ${student.name.split(" ")[0]}`}
                onPress={() =>
                  navigation.navigate("FriendRound", { id: student.id })
                }
              />
              <Action
                label={`Remove ${student.name} from mutual friends`}
                onPress={() => {
                  setRemove(student.id);
                  setError("");
                }}
                style={s.link}
              >
                <Text style={s.small}>Manage this connection</Text>
              </Action>
            </View>
          ))}
        </View>
      ) : (
        <View style={s.empty}>
          <Icon name="tribes" size={48} />
          <Text style={s.name}>
            {mutual.length
              ? "No mutuals match those filters."
              : "Your circle starts with a hello."}
          </Text>
          <Text style={s.body}>
            {mutual.length
              ? "Try another name or browse all your mutuals."
              : "Accept a sample incoming request to see your first mutual friend here."}
          </Text>
          <PrimaryAction
            label={
              mutual.length ? "Reset friend filters" : "See incoming requests"
            }
            onPress={() => {
              if (mutual.length) {
                setQuery("");
                setCollege(false);
              } else navigation.navigate("Requests", { view: "incoming" });
            }}
          />
        </View>
      )}
      {auth.mode === "preview" ? <View style={s.soft}>
        <Icon name="dna" size={30} />
        <Text style={s.name}>Same web. Different worlds.</Text>
        <Text style={s.body}>
          Next: a private 10-question round with a mutual friend. Explore the
          setup now; live play comes later.
        </Text>
      </View> : <Text style={s.caption}>Only approved, completed same-college students appear here. Private answers and contact details are never included.</Text>}
      <Sheet
        visible={!!remove}
        title="Manage this connection"
        onClose={() => {
          if (!busy) setRemove(null);
        }}
      >
        <View style={{ gap: 17 }}>
          <Text style={s.body}>
            {auth.mode === "emulator" ? `Remove ${selectedRemote?.displayName ?? "this person"} from your accepted connections?` : `Remove ${selected?.name ?? "this person"} from your local mutual-friend preview? Nobody will be notified. You can send a new sample request afterwards.`}
          </Text>
          {error && (
            <Text accessibilityRole="alert" style={s.error}>
              {error}
            </Text>
          )}
          <PrimaryAction
            label={busy ? "Removing…" : auth.mode === "emulator" ? "Remove connection" : "Remove preview friendship"}
            disabled={busy}
            onPress={confirm}
          />
          <Action
            label="Keep this friend"
            disabled={busy}
            onPress={() => setRemove(null)}
            style={s.toggle}
          >
            <Text style={s.medium}>Keep this friend</Text>
          </Action>
        </View>
      </Sheet>
    </Frame>
  );
}
export function FriendRoundScreen({ navigation, route }: any) {
  const auth = useFirebaseSession();
  const { mutual, ready } = useConnections();
  const [avatar, setAvatar] = useState(0);
  useEffect(() => {
    if (auth.mode !== "preview") return;
    let alive = true;
    AsyncStorage.getItem("vibecheck.profile-preview.v1")
      .then((raw) => {
        if (raw && alive) {
          try {
            const p = JSON.parse(raw);
            if (Number.isInteger(p.avatar) && p.avatar >= 0 && p.avatar < 9)
              setAvatar(p.avatar);
          } catch {}
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [auth.mode]);
  const student = students.find((s) => s.id === route.params?.id);
  const [category, setCategory] = useState("friendship");
  const cat = categories.find((c) => c.id === category)!;
  if (auth.mode !== "preview") return <Frame navigation={navigation} brand="VIBECHECK / FRIEND ROUND" title="FRIEND ROUNDS ARE PREVIEW ONLY."><View style={s.empty}><Text style={s.body}>Live rounds are not part of the connections service yet.</Text></View></Frame>;
  if (!ready)
    return (
      <Frame navigation={navigation} title="LOADING YOUR CIRCLE.">
        <ActivityIndicator color={c.purple} />
      </Frame>
    );
  if (!student || !mutual.includes(student.id))
    return (
      <Frame
        navigation={navigation}
        brand="VIBECHECK / FRIEND ROUND"
        title={"A MUTUAL\nHELLO FIRST."}
      >
        <View style={s.empty}>
          <Icon name="heart" size={45} />
          <Text style={s.body}>
            Friend rounds are reserved for mutual friends. Accept a sample
            request before exploring this setup.
          </Text>
          <PrimaryAction
            label="See incoming requests"
            onPress={() =>
              navigation.navigate("Requests", { view: "incoming" })
            }
          />
        </View>
      </Frame>
    );
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / FRIEND ROUND"
      title={"TWO BRAINS.\nONE LITTLE TEST."}
      subtitle="Pick your world. Find your wavelength."
      footer={
        <PrimaryAction
          label="Invite to demo round"
          onPress={() =>
            navigation.navigate("RoundPlay", { id: student.id, category })
          }
        />
      }
    >
      <PreviewNote />
      <View style={s.pair}>
        <Avatar variant={avatar} size={72} />
        <View style={{ alignItems: "center", gap: 5 }}>
          <Icon name="dna" size={29} />
          <Text style={s.kicker}>
            YOU + {student.name.split(" ")[0].toUpperCase()}
          </Text>
        </View>
        <StudentAvatar variant={student.avatar} size={72} />
      </View>
      <Heading>Pick a world to compare</Heading>
      <View style={s.stack}>
        {categories.map((categ) => (
          <Action
            key={categ.id}
            label={`Choose ${categ.title} for friend round`}
            selected={category === categ.id}
            onPress={() => setCategory(categ.id)}
            style={[
              s.choice,
              {
                backgroundColor: category === categ.id ? categ.color : c.paper,
                borderWidth: category === categ.id ? 2 : 1,
              },
            ]}
          >
            <Icon name={categ.icon} size={23} />
            <View style={{ flex: 1 }}>
              <Text style={s.medium}>{categ.title}</Text>
              <Text style={s.small}>{categ.subtitle}</Text>
            </View>
            <Icon name={category === categ.id ? "check" : "arrow"} size={19} />
          </Action>
        ))}
      </View>
      <View style={[s.summary, { backgroundColor: cat.color }]}>
        <Text style={s.kicker}>YOUR ROUND SETUP</Text>
        <Text style={s.name}>
          {cat.title} with {student.name.split(" ")[0]}
        </Text>
        <Text style={s.body}>10 shared questions · both answer privately</Text>
      </View>
      <Heading>How the live round will work</Heading>
      <View style={s.stack}>
        {[
          [
            "01",
            "Same question. Same moment.",
            "Both friends receive the same question and lock an answer.",
          ],
          [
            "02",
            "Still thinking? We’ll wait.",
            "Only a thinking / locked status is visible. Your answers stay hidden from each other.",
          ],
          [
            "03",
            "Ten questions. One shared result.",
            "The result compares your answers. Choose prediction mode to see how well you know each other.",
          ],
          [
            "04",
            "Your score. Your choice.",
            "The result stays private. A college leaderboard entry needs both friends to opt in.",
          ],
        ].map(([n, title, body]) => (
          <View style={s.rule} key={n}>
            <Text style={s.number}>{n}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.medium}>{title}</Text>
              <Text style={s.body}>{body}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={s.soft}>
        <Icon name="moon" size={25} />
        <Text style={s.medium}>Try the whole round, locally.</Text>
        <Text style={s.body}>
          Your friend is simulated in the demo. Choose either round mode next.
          Real invitations and two-device syncing come with the backend.
        </Text>
      </View>
    </Frame>
  );
}
const s = StyleSheet.create({
  preview: {
    backgroundColor: c.yellow,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 13,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 22,
  },
  small: { fontFamily: f.body, fontSize: 12, lineHeight: 18, color: c.ink },
  body: { fontFamily: f.body, fontSize: 14, lineHeight: 22, color: c.ink },
  medium: { fontFamily: f.bold, fontSize: 13, lineHeight: 20, color: c.ink },
  name: { fontFamily: f.display, fontSize: 25, lineHeight: 32, color: c.ink },
  kicker: {
    fontFamily: f.bold,
    fontSize: 10,
    letterSpacing: 0.9,
    lineHeight: 17,
    color: c.ink,
  },
  caption: {
    fontFamily: f.body,
    fontSize: 11,
    lineHeight: 18,
    color: c.muted,
    marginTop: 25,
  },
  controls: { flexDirection: "row", gap: 10, marginBottom: 22 },
  toggle: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: c.ink,
    backgroundColor: c.mint,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  feedback: {
    backgroundColor: c.mint,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    gap: 12,
    marginBottom: 18,
  },
  error: {
    fontFamily: f.medium,
    fontSize: 12,
    color: c.error,
    lineHeight: 20,
    marginBottom: 12,
  },
  stack: { gap: 17, marginTop: 16, marginBottom: 23 },
  card: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    padding: 18,
    gap: 14,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 77,
  },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  tag: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 99,
    paddingVertical: 7,
    paddingHorizontal: 12,
    backgroundColor: c.lavender,
  },
  link: { minHeight: 44, justifyContent: "center", alignItems: "center" },
  empty: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 22,
    backgroundColor: c.mint,
    padding: 22,
    gap: 17,
    marginTop: 18,
    marginBottom: 23,
  },
  soft: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 22,
    backgroundColor: c.lavender,
    padding: 20,
    gap: 13,
  },
  counter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 17,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 19,
    backgroundColor: c.mint,
    marginBottom: 22,
  },
  badge: {
    height: 50,
    width: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 14,
    backgroundColor: c.white,
    marginBottom: 18,
  },
  input: {
    flex: 1,
    minHeight: 50,
    fontFamily: f.body,
    fontSize: 13,
    color: c.ink,
  },
  web: {
    backgroundColor: c.lavender,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 17,
    padding: 9,
  },
  pair: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: c.mint,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 22,
    padding: 20,
    marginBottom: 25,
  },
  choice: {
    borderColor: c.ink,
    borderRadius: 17,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  summary: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 18,
    padding: 20,
    gap: 9,
    marginBottom: 25,
  },
  rule: { flexDirection: "row", gap: 15, alignItems: "flex-start" },
  number: { fontFamily: f.display, fontSize: 24, color: c.purple },
});
