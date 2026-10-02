import React from "react";
import Svg, { Path, Circle, Rect, Ellipse, G } from "react-native-svg";
import { View, Text, StyleSheet } from "react-native";
import { colors as c, fonts as f } from "../theme/tokens";
import { TribeEntrance } from "./TribeArtwork";
export type SettingsArt =
  | "gear"
  | "lock"
  | "bell"
  | "flask"
  | "clipboard"
  | "shield"
  | "headset"
  | "warning"
  | "exit"
  | "eye"
  | "download"
  | "trash"
  | "clock"
  | "screen"
  | "storage"
  | "leaf"
  | "mute"
  | "people";
export function SettingsSticker({
  name,
  size = 42,
}: {
  name: SettingsArt;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      accessible={false}
      aria-hidden
    >
      <G
        stroke={c.ink}
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {name === "gear" && (
          <>
            <Path
              d="m33 5 14 0 3 11 11 6 11-3 7 14-10 7-1 12 9 8-8 12-12-4-10 6-2 12H30l-3-12-11-5-10 4-7-13 10-8V40l-9-7 7-14 11 4 10-7Z"
              fill={c.yellow}
            />
            <Circle cx="40" cy="41" r="13" fill={c.purple} />
          </>
        )}
        {name === "lock" && (
          <>
            <Path d="M24 35V22c0-24 32-24 32 0v13" fill="none" />
            <Rect
              x="15"
              y="32"
              width="50"
              height="39"
              rx="8"
              fill={c.lavender}
            />
            <Circle cx="40" cy="48" r="5" fill={c.yellow} />
            <Path d="M40 52v9" />
          </>
        )}
        {name === "bell" && (
          <>
            <Path
              d="M14 58q11-5 10-24c-1-28 33-28 32 0 0 19 6 21 10 24Z"
              fill={c.yellow}
            />
            <Path d="M31 65q9 14 18 0M37 9V5h6v4" fill={c.yellow} />
            <Path
              d="M56 9c8-12 26-3 15 13l-10 9-11-13c-4-7-2-10 6-9Z"
              fill="#FF777D"
            />
          </>
        )}
        {name === "flask" && (
          <>
            <Path
              d="M30 7h20v7h-5v19l22 33q3 7-6 7H18q-8 0-4-8l21-32V14h-5Z"
              fill={c.paper}
            />
            <Path d="m26 47-11 21h50L51 47Z" fill={c.lavender} />
            <Circle cx="37" cy="58" r="4" fill={c.yellow} />
            <Circle cx="50" cy="64" r="2" fill={c.yellow} />
            <Path d="m10 23 2-5 2 5 5 2-5 2-2 5-2-5-5-2Z" fill={c.yellow} />
          </>
        )}
        {name === "clipboard" && (
          <>
            <Rect x="16" y="13" width="47" height="61" rx="4" fill={c.paper} />
            <Rect x="28" y="7" width="22" height="13" rx="4" fill={c.yellow} />
            <Path
              d="m24 31 3 3 7-8m-10 21 3 3 7-8m-10 21 3 3 7-8M39 31h14M39 47h12M39 62h10"
              fill="none"
            />
            <Path d="m51 57 19-25 7 6-20 25-10 5Z" fill={c.yellow} />
          </>
        )}
        {name === "shield" && (
          <>
            <Path
              d="M40 5 67 17v26Q64 61 40 76 16 61 13 43V17Z"
              fill={c.mint}
            />
            <Path d="m26 39 10 10 18-22" fill="none" strokeWidth={6} />
          </>
        )}
        {name === "headset" && (
          <>
            <Path d="M11 45v-7c0-41 58-41 58 0v16q0 16-20 16" fill="none" />
            <Rect x="5" y="31" width="15" height="29" rx="7" fill={c.purple} />
            <Rect x="60" y="31" width="15" height="29" rx="7" fill={c.purple} />
            <Rect x="38" y="65" width="15" height="9" rx="4" fill={c.yellow} />
          </>
        )}
        {name === "warning" && (
          <>
            <Path d="m40 6 35 61q3 7-5 7H10q-9 0-5-7Z" fill="#FFB9AC" />
            <Path d="M40 28v22" strokeWidth={6} />
            <Circle cx="40" cy="61" r="3" fill={c.ink} />
          </>
        )}
        {name === "exit" && (
          <>
            <Path d="M39 9H12v62h27" fill={c.lavender} />
            <Path
              d="M30 40h43m-13-13 13 13-13 13"
              fill="none"
              strokeWidth={5}
            />
          </>
        )}
        {name === "eye" && (
          <>
            <Path d="M4 40Q40-7 76 40 40 87 4 40Z" fill={c.paper} />
            <Circle cx="40" cy="40" r="12" fill={c.lavender} />
            <Path d="m9 8 62 64" strokeWidth={5} />
          </>
        )}
        {name === "download" && (
          <>
            <Path d="M40 7v40m-13-13 13 13 13-13" fill="none" strokeWidth={5} />
            <Path d="M12 48v23h56V48" fill={c.mint} />
          </>
        )}
        {name === "trash" && (
          <>
            <Path
              d="M16 21h48M29 21V9h22v12M21 22l4 49h30l4-49"
              fill="#FFB9AC"
            />
            <Path d="M34 32v27m13-27v27" />
          </>
        )}
        {name === "clock" && (
          <>
            <Circle cx="40" cy="40" r="32" fill={c.yellow} />
            <Path d="M40 18v24l15 8" fill="none" strokeWidth={4} />
          </>
        )}
        {name === "screen" && (
          <>
            <Rect
              x="8"
              y="13"
              width="64"
              height="43"
              rx="5"
              fill={c.lavender}
            />
            <Path d="M40 56v14M24 70h32M24 25h31m-31 10h22" fill="none" />
          </>
        )}
        {name === "storage" && (
          <>
            <Ellipse cx="40" cy="17" rx="29" ry="11" fill={c.mint} />
            <Path d="M11 17v43c0 16 58 16 58 0V17" fill={c.mint} />
            <Ellipse cx="40" cy="17" rx="29" ry="11" fill={c.mint} />
            <Path
              d="M11 37c0 15 58 15 58 0m-58 20c0 15 58 15 58 0"
              fill="none"
            />
          </>
        )}
        {name === "leaf" && (
          <>
            <Path
              d="M40 62Q0 37 12 13q37-4 28 43 0-40 30-44 9 43-30 50Z"
              fill={c.mint}
            />
            <Path d="M40 67V40m0 14-17-24m17 29 19-28" fill="none" />
            <Path d="M21 66h38l-4 11H25Z" fill={c.yellow} />
          </>
        )}
        {name === "mute" && (
          <>
            <Path d="M9 30h17l19-17v54L26 50H9Z" fill={c.lavender} />
            <Path d="m56 29 15 22m0-22L56 51" strokeWidth={4} />
          </>
        )}
        {name === "people" && (
          <>
            <Circle cx="26" cy="21" r="11" fill={c.lavender} />
            <Circle cx="55" cy="25" r="10" fill={c.yellow} />
            <Path
              d="M8 67V50c0-26 34-26 34 0v17Zm35 0V51c0-23 30-23 30 0v16Z"
              fill={c.purple}
            />
          </>
        )}
      </G>
    </Svg>
  );
}
export function SettingsMascot({ kind = "gear" }: { kind?: SettingsArt }) {
  const girl = kind === "exit";
  return (
    <Svg
      width={126}
      height={126}
      viewBox="0 0 145 145"
      accessible={false}
      aria-hidden
    >
      <G
        stroke={c.ink}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M13 139q3-43 47-47 29 4 43 47Z" fill={c.purple} />
        {girl && (
          <Path d="M24 88q-11-67 37-66 40-6 36 65l-12 24-60-1Z" fill={c.ink} />
        )}
        <Path d="M51 81v21q10 10 20 0V81" fill="#F0C39A" />
        <Ellipse cx="61" cy="63" rx="28" ry="33" fill="#F0C39A" />
        <Path
          d={
            girl
              ? "M32 58q-5-42 39-37 26 4 23 42-20-8-33-24-4 15-29 19Z"
              : "M31 55q-12-21 7-25-2-16 18-10 18-13 22-1 23-10 18 13 10 10-7 24-7-23-24-23-7 18-34 22Z"
          }
          fill={c.ink}
        />
        <Circle cx="51" cy="63" r="2" fill={c.ink} />
        <Circle cx="73" cy="63" r="2" fill={c.ink} />
        <Path d="m62 65-3 10h5m-14 7q11 12 24-2" fill="none" />
        <Path d="m38 108 18 13 21-13m-21 13-1 17m12-17 2 17" fill="none" />
        <Path d="m86 117 12-19 3-12 17 5-4 21q-5 15-13 20Z" fill={c.purple} />
        <Path
          d="m100 94-4-14q-1-6 4-7l5 11-1-20q1-5 5-4l4 19 2-20q4-3 6 1l1 23 5-14q6-2 6 4l-5 27Z"
          fill="#F0C39A"
        />
        {kind === "headset" && (
          <>
            <Path
              d="M27 62V48c0-47 69-47 69 0v25q0 11-16 13"
              fill="none"
              strokeWidth="5"
            />
            <Rect
              x="21"
              y="48"
              width="13"
              height="23"
              rx="6"
              fill={c.lavender}
            />
            <Rect
              x="90"
              y="48"
              width="13"
              height="23"
              rx="6"
              fill={c.lavender}
            />
            <Rect x="73" y="82" width="14" height="7" rx="3" fill={c.yellow} />
          </>
        )}
        <Path
          d="m9 30 3-8 3 8 8 3-8 3-3 8-3-8-8-3Zm114-9 2-6 2 6 6 2-6 2-2 6-2-6-6-2Z"
          fill={c.yellow}
        />
        {kind === "gear" && (
          <G transform="translate(100 42) scale(.7)">
            <SettingsSticker name="gear" size={60} />
          </G>
        )}
      </G>
    </Svg>
  );
}
export function SettingsBanner({
  art,
  title,
  copy,
  character = false,
  color = c.lavender,
}: {
  art: SettingsArt;
  title: string;
  copy: string;
  character?: boolean;
  color?: string;
}) {
  return (
    <TribeEntrance float>
      <View style={[s.banner, { backgroundColor: color }]}>
        {character ? (
          <SettingsMascot kind={art} />
        ) : (
          <SettingsSticker name={art} size={68} />
        )}
        <View style={{ flex: 1, gap: 7 }}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.body}>{copy}</Text>
        </View>
      </View>
    </TribeEntrance>
  );
}
const s = StyleSheet.create({
  banner: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 22,
  },
  title: { fontFamily: f.bold, fontSize: 16, lineHeight: 23, color: c.ink },
  body: { fontFamily: f.body, fontSize: 13, lineHeight: 20, color: c.ink },
});
