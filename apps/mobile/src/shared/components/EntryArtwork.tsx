import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, {
  Path,
  Circle,
  Rect,
  G,
  Text as SvgText,
  Line,
} from "react-native-svg";
import { colors as c, fonts as f } from "../theme/tokens";
import { TribeEntrance } from "./TribeArtwork";
export function EntryLogo({
  part = "both",
  size = 220,
}: {
  part?: "v" | "c" | "both";
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size * 0.64}
      viewBox="0 0 300 190"
      accessible={false}
    >
      {part !== "c" && (
        <G>
          <Path
            d="M18 20h47l33 97 36-97h48l-63 154H75Z"
            fill={c.ink}
            transform="translate(5 7)"
          />
          <Path
            d="M18 20h47l33 97 36-97h48l-63 154H75Z"
            fill={c.yellow}
            stroke={c.ink}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <Path
            d="M45 124 28 82c-5-14-17-8-13 3l17 48-1-67c0-14 16-14 16 0l3 48c22-3 44 11 40 35-3 22-25 30-45 17-13-8-20-18-16-30 2-7 12-11 21-1l9 11"
            fill={c.paper}
            stroke={c.ink}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <Path
            d="M31 135c14-13 26-6 32 3 M38 147c14-10 25-2 26 6"
            fill="none"
            stroke={c.ink}
            strokeWidth="3"
          />
        </G>
      )}
      {part !== "v" && (
        <G>
          <Path
            d="M277 58c-24-31-79-39-112-12-32 26-33 79-3 108 28 29 85 21 111-11l-34-27c-12 17-37 17-47 3-10-15-8-35 5-44 12-9 28-4 37 7Z"
            fill={c.ink}
            transform="translate(5 7)"
          />
          <Path
            d="M277 58c-24-31-79-39-112-12-32 26-33 79-3 108 28 29 85 21 111-11l-34-27c-12 17-37 17-47 3-10-15-8-35 5-44 12-9 28-4 37 7Z"
            fill={c.purple}
            stroke={c.ink}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <Path
            d="M251 136c-10-1-20-13-16-24l7-24c4-12 17-8 14 3l-4 16h32c13 0 13 15 0 15h-20c15 2 14 15 0 15 13 2 11 14-2 14-9 0-17-5-19-10"
            fill={c.paper}
            stroke={c.ink}
            strokeWidth="4"
            strokeLinecap="round"
          />
        </G>
      )}
    </Svg>
  );
}
export function EntryMascot({
  color = c.purple,
  glasses = false,
  size = 210,
}: {
  color?: string;
  glasses?: boolean;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size * 0.85}
      viewBox="0 0 250 220"
      accessible={false}
    >
      <Path
        d="M47 213c1-67 30-74 73-74s63 15 65 74Z"
        fill={color}
        stroke={c.ink}
        strokeWidth="4"
      />
      <Path
        d="M97 148 120 174 144 148 M120 174v36 M100 169v21 M139 169v21"
        fill="none"
        stroke={c.ink}
        strokeWidth="4"
      />
      <Path
        d="M81 84c-18-20-9-51 14-55 3-16 21-18 30-10 18-12 29-5 35 7 23 0 28 22 18 36l-6 36Z"
        fill={c.ink}
      />
      <Path
        d="M86 75c-14-3-14 22 2 24v17c0 42 65 48 72 6l2-22c20 1 20-26 4-25-7-9-11-21-10-32-23 23-50 14-69 32Z"
        fill={c.paper}
        stroke={c.ink}
        strokeWidth="3"
      />
      <Path
        d="M101 82h10 M139 82h10 M126 86v17h-8 M109 113c11 13 22 13 34-1"
        fill="none"
        stroke={c.ink}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Circle cx="106" cy="92" r="3.5" fill={c.ink} />
      <Circle cx="142" cy="92" r="3.5" fill={c.ink} />
      {glasses && (
        <G fill="none" stroke={c.ink} strokeWidth="3">
          <Circle cx="106" cy="92" r="13" />
          <Circle cx="142" cy="92" r="13" />
          <Path d="M119 91h10" />
        </G>
      )}
      <Path
        d="M172 188c17-8 30-21 37-47l-22-12c-5 14-11 21-28 24"
        fill={color}
        stroke={c.ink}
        strokeWidth="4"
      />
      <Path
        d="M188 130 183 107c-2-9 9-11 12-2l4 14 1-37c0-11 12-10 12 0l-1 37 13-29c5-10 16-4 11 6l-14 34 10-5c11-5 15 6 4 12l-22 15c-14 6-25-3-25-22Z"
        fill={c.paper}
        stroke={c.ink}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <Path
        d="M27 69l7 11 12-3-7 10 7 11-12-4-8 9 1-12-10-6 12-3Z M215 39l3 8 9 2-8 4-1 9-5-7-9 2 5-7-4-8 8 4Z"
        fill={c.yellow}
        stroke={c.ink}
        strokeWidth="2"
      />
      <Path
        d="M34 128l-14-4 M41 140l-15 6 M213 175l13 8 M208 190l3 15"
        stroke={c.ink}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function EntrySticker({
  kind,
  size = 82,
}: {
  kind: string;
  size?: number;
}) {
  const paths: Record<string, string> = {
    hourglass:
      "M30 18h40v10c0 12-12 17-17 22 5 5 17 11 17 22v10H30V72c0-11 12-17 17-22-5-5-17-10-17-22Z M26 17h48 M26 83h48 M37 29l13 15 13-15 M36 75l14-15 14 15Z",
    check: "M25 50 43 68 78 30",
    id: "M12 22h76v56H12Z M21 36h23v30H21Z M54 38h24 M54 49h18 M54 60h24",
    mail: "M12 25h76v52H12Z M12 25l38 28 38-28",
    mood: "M21 43h58 M23 43l4 14h16l5-14 M52 43l5 14h16l5-14 M33 69q17 14 34 0",
    interest:
      "M32 18v52c-26-6-27 22-7 18 11-2 15-10 15-18V36l37-9v31c-25-4-24 22-6 18 11-2 14-10 14-18V10Z",
    hangout: "M13 76 37 24 59 65 70 38 90 76Z M27 46 37 24 49 46 M58 23h.1",
    friend: "M50 82C-15 42 23 4 50 32 77 4 115 42 50 82Z",
    team: "M26 30a10 10 0 1 0 20 0 10 10 0 1 0-20 0 M61 30a10 10 0 1 0 20 0 10 10 0 1 0-20 0 M14 82V66c0-29 43-29 43 0v16Z M60 53c22-9 30 7 30 15v14H64",
    values:
      "M50 12 82 25v25c0 17-18 31-32 39-14-8-32-22-32-39V25Z M33 50l12 12 22-25",
    college:
      "M10 38 50 13 90 38Z M17 43v36 M38 43v36 M62 43v36 M83 43v36 M10 82h80",
    camera:
      "M13 31h21l7-11h20l7 11h19v49H13Z M66 55a16 16 0 1 0-32 0 16 16 0 1 0 32 0",
    confetti:
      "M17 85 32 40 61 70Z M53 17l7 13 M76 20l-3 17 M79 50l13 4 M37 18l-7 8 M60 42l9-8",
    spark:
      "M50 10c0 27 13 40 40 40-27 0-40 13-40 40 0-27-13-40-40-40 27 0 40-13 40-40Z",
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <Circle
        cx="50"
        cy="50"
        r="46"
        fill={
          kind === "check"
            ? c.mint
            : kind === "hourglass"
              ? c.lavender
              : c.yellow
        }
        stroke={c.ink}
        strokeWidth="2"
      />
      <Path
        d={paths[kind] || paths.spark}
        fill={["check", "mood"].includes(kind) ? "none" : c.paper}
        stroke={c.ink}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function EntryHero({
  kind = "mascot",
  title,
  body,
}: {
  kind?: string;
  title?: string;
  body?: string;
}) {
  return (
    <View style={s.hero}>
      <TribeEntrance float>
        {kind === "mascot" ? (
          <EntryMascot />
        ) : kind === "team" ? (
          <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
            <EntryMascot size={105} color={c.mint} />
            <EntryMascot size={150} />
            <EntryMascot size={105} color={c.yellow} glasses />
          </View>
        ) : (
          <EntrySticker kind={kind} size={145} />
        )}
      </TribeEntrance>
      {title && <Text style={s.title}>{title}</Text>}
      {body && <Text style={s.body}>{body}</Text>}
    </View>
  );
}
export function EntryScatter() {
  return (
    <Svg width="100%" height={72} viewBox="0 0 360 72" accessible={false}>
      <G fill={c.ink}>
        {[0, 1, 2, 3, 4].flatMap((i) =>
          [0, 1, 2].map((j) => (
            <Circle
              key={`${i}${j}`}
              cx={260 + i * 17}
              cy={12 + j * 17}
              r={1.8}
            />
          )),
        )}
      </G>
      <Path
        d="M23 13v20 M13 23h20 M105 11l17 27H88Z M183 24c27-21 25 21 3 9-18-10 21-28 28-2"
        stroke={c.ink}
        strokeWidth="2"
        fill={c.yellow}
      />
      <Rect
        x={52}
        y={46}
        width={18}
        height={18}
        fill={c.purple}
        stroke={c.ink}
        strokeWidth="2"
      />
    </Svg>
  );
}
const s = StyleSheet.create({
  hero: { alignItems: "center", paddingVertical: 18, gap: 12 },
  title: {
    fontFamily: f.display,
    fontSize: 29,
    color: c.ink,
    textAlign: "center",
  },
  body: {
    fontFamily: f.body,
    fontSize: 15,
    lineHeight: 23,
    color: c.muted,
    textAlign: "center",
    maxWidth: 290,
  },
});
