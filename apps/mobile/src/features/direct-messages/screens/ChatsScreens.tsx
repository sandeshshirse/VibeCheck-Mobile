import React from "react";
import { Text, View } from "react-native";
import { Frame } from "../../dna/screens/LabScreens";
import { Icon } from "../../../shared/components/Artwork";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";

export function ChatsScreen({ navigation }: any) {
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / CHATS"
      title={`A QUIETER\nCORNER.`}
      subtitle="Personal conversations"
    >
      <View
        style={{
          alignItems: "center",
          backgroundColor: c.lavender,
          borderColor: c.ink,
          borderRadius: 20,
          borderWidth: 1.5,
          gap: 14,
          marginTop: 20,
          padding: 24,
        }}
      >
        <Icon name="chat" size={42} />
        <Text
          accessibilityRole="header"
          style={{ color: c.ink, fontFamily: f.bold, fontSize: 19 }}
        >
          Personal chats aren’t connected yet.
        </Text>
        <Text style={{ color: c.ink, fontFamily: f.body, lineHeight: 22 }}>
          This preview has no personal conversation list or individual threads.
          Nothing is sent, synced, or encrypted here.
        </Text>
      </View>
    </Frame>
  );
}

export function ChatConversationScreen({ navigation }: any) {
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / CHAT"
      title={`NO THREAD\nAVAILABLE.`}
      subtitle="Personal conversations are not implemented in this preview."
    >
      <View
        style={{
          alignItems: "center",
          backgroundColor: c.paper,
          borderColor: c.ink,
          borderRadius: 18,
          borderWidth: 1.5,
          gap: 10,
          marginTop: 20,
          padding: 18,
        }}
      >
        <Icon name="chat" size={32} />
        <Text style={{ color: c.ink, fontFamily: f.body, lineHeight: 22 }}>
          No messages are available. Live delivery and end-to-end encryption
          are not implemented.
        </Text>
      </View>
    </Frame>
  );
}
