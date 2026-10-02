import { useSettings } from "../../settings/state/Settings";
import React, { useCallback, useState } from "react";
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
} from "../../../shared/components/Primitives";
import { Icon, StudentAvatar } from "../../../shared/components/Artwork";
import { DNACard } from "../../../shared/components/DNACard";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
import { categories } from "../../dna/data/lab";
import { initialProfile } from "../../profile/data/profile";
import { myCollege, students, Student } from "../data/students";
import { useConnections } from "../../connections/state/Connections";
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
function BottomNav({
  navigation,
  current,
}: {
  navigation: any;
  current: "Discover" | "Profile";
}) {
  return (
    <View style={s.bottom}>
      <Action
        label="My profile"
        selected={current === "Profile"}
        onPress={() => navigation.popTo("Profile")}
        style={s.navItem}
      >
        <Icon name="profile" size={21} />
        <Text style={s.small}>Profile</Text>
      </Action>
      <View style={[s.navItem, s.active]}>
        <Icon name="search" size={21} />
        <Text style={s.medium}>Discover</Text>
      </View>
      <Action
        label="View connection requests"
        onPress={() => navigation.navigate("Requests", { view: "incoming" })}
        style={s.navItem}
      >
        <Icon name="heart" size={21} />
        <Text style={s.small}>Requests</Text>
      </Action>
    </View>
  );
}
export function DiscoverScreen({ navigation }: any) {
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
      footer={<BottomNav navigation={navigation} current="Discover" />}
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
export function StudentScreen({ navigation, route }: any) {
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
    </Frame>
  );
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
  bottom: { flexDirection: "row", justifyContent: "space-around", gap: 15 },
  navItem: {
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    minHeight: 55,
    paddingHorizontal: 16,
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
