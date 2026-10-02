import { useSettings } from "../../features/settings/state/Settings";
import React, { useRef, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Action } from "./Primitives";
import { Icon } from "./Artwork";
import { Student } from "../../features/discovery/data/students";
import { useConnections } from "../../features/connections/state/Connections";
import { colors as c, fonts as f } from "../theme/tokens";
export function RelationshipAction({
  student,
  navigation,
  onDecision,
}: {
  student: Student;
  navigation?: any;
  onDecision?: (accepted: boolean) => void;
}) {
  const { pending, incoming, mutual, ready, change, respond } =
    useConnections();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const lock = useRef(false);
  const { prefs, ready: settingsReady } = useSettings();
  const sent = pending.includes(student.id),
    received = incoming.includes(student.id),
    friends = mutual.includes(student.id);
  const act = async (accept?: boolean) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      if (received && accept !== undefined) {
        await respond(student.id, accept);
        setNotice(
          accept
            ? "You’re mutuals in this preview."
            : "Sample request declined.",
        );
        onDecision?.(accept);
      } else {
        await change(student.id, !sent);
        setNotice(
          sent
            ? "Preview request removed."
            : "Preview request saved. Nobody was notified.",
        );
      }
    } catch {
      setError("Could not save. Please try again.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  if (prefs.blocked.includes(student.id))
    return (
      <View style={s.action}>
        <Text style={s.text}>Blocked in this preview</Text>
        {navigation && (
          <Action
            label="Manage blocked accounts"
            onPress={() =>
              navigation.navigate("SettingsSafety", { tab: "Blocked" })
            }
          >
            <Text style={s.small}>Manage →</Text>
          </Action>
        )}
      </View>
    );
  return (
    <View style={{ gap: 8 }}>
      {friends ? (
        <View>
          <View style={[s.action, { backgroundColor: c.mint }]}>
            <Icon name="check" size={19} />
            <Text style={s.text}>Mutual friends · preview</Text>
            <Icon name="spark" size={19} />
          </View>
          {navigation && (
            <Action
              label={`Open friend round with ${student.name}`}
              onPress={() =>
                navigation.navigate("FriendRound", { id: student.id })
              }
              style={[s.action, { marginTop: 9 }]}
            >
              <Text style={s.text}>Explore a friend round</Text>
              <Icon name="arrow" size={18} />
            </Action>
          )}
        </View>
      ) : received ? (
        <View style={{ gap: 9 }}>
          <Text style={s.small}>They sent you a sample hello.</Text>
          <View style={s.row}>
            <Action
              stretch
              label={`Accept request from ${student.name}`}
              disabled={!ready || !settingsReady || busy}
              onPress={() => act(true)}
              style={s.action}
            >
              <Icon name="check" size={18} />
              <Text style={s.text}>{busy ? "Saving…" : "Accept"}</Text>
            </Action>
            <Action
              stretch
              label={`Decline request from ${student.name}`}
              disabled={!ready || !settingsReady || busy}
              onPress={() => act(false)}
              style={[s.action, { backgroundColor: c.paper }]}
            >
              <Icon name="close" size={18} />
              <Text style={s.text}>Decline</Text>
            </Action>
          </View>
        </View>
      ) : (
        <Action
          label={
            sent
              ? `Cancel request to ${student.name}`
              : `Send request to ${student.name}`
          }
          disabled={!ready || !settingsReady || busy}
          onPress={() => act()}
          style={[s.action, sent && { backgroundColor: c.mint }]}
        >
          <Icon name={sent ? "check" : "heart"} size={18} />
          <Text style={s.text}>
            {busy
              ? "Saving…"
              : sent
                ? "Pending · tap to cancel"
                : "Send request"}
          </Text>
          <Icon name={sent ? "close" : "arrow"} size={18} />
        </Action>
      )}
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {notice && (
        <Text accessibilityLiveRegion="polite" style={s.small}>
          {notice}
        </Text>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  action: {
    minHeight: 50,
    padding: 12,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 14,
    backgroundColor: c.yellow,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 9,
  },
  text: { fontFamily: f.bold, fontSize: 13, lineHeight: 20, color: c.ink },
  small: { fontFamily: f.body, fontSize: 12, lineHeight: 18, color: c.ink },
  error: { fontFamily: f.medium, fontSize: 12, lineHeight: 19, color: c.error },
  row: { flexDirection: "row", gap: 10 },
});
