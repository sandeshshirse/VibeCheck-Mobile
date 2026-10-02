import React from "react";
import Svg, { Path, Rect, Circle, Line, G, Text as ST } from "react-native-svg";
import { View, Text } from "react-native";
import { EntryMascot } from "./EntryArtwork";
import { TribeEntrance } from "./TribeArtwork";
import { colors as c, fonts as f } from "../theme/tokens";
export type VPArt =
  | "members"
  | "announce"
  | "poll"
  | "shield"
  | "dna"
  | "report"
  | "export"
  | "bolt"
  | "campus";
export function VPSticker({ kind, size = 66 }: { kind: VPArt; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      accessible={false}
      aria-hidden
    >
      <G
        stroke={c.ink}
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {kind === "campus" ? (
          <>
            <Path d="M12 82V38L48 15L87 38V82Z" fill={c.white} />
            <Rect x={37} y={26} width={26} height={56} fill={c.lavender} />
            <Path d="M50 6V17M50 6h21l-6 6H50" fill={c.yellow} />
            <Circle cx={50} cy={39} r={8} fill={c.yellow} />
            <Path d="M50 35v5l4 3M44 82V64h13v18" fill="none" />
            {[20, 70].map((x) => (
              <G key={x}>
                <Rect x={x} y={45} width={9} height={11} fill={c.mint} />
                <Rect x={x} y={63} width={9} height={11} fill={c.mint} />
              </G>
            ))}
            <Path d="M5 85H95" />
          </>
        ) : kind === "members" ? (
          <>
            <Circle cx={43} cy={27} r={14} fill={c.purple} />
            <Path d="M15 73V58q0-28 55-1v16Z" fill={c.lavender} />
            <Circle cx={72} cy={30} r={10} fill={c.yellow} />
            <Path d="M72 48q17 0 17 22H74" fill={c.yellow} />
            <Path d="M72 73h24M84 61v24" />
          </>
        ) : kind === "announce" ? (
          <>
            <Path d="M17 39L67 20v55L17 58Z" fill={c.mint} />
            <Rect x={8} y={37} width={15} height={22} rx={4} fill={c.purple} />
            <Path d="M27 61l3 23H44L38 66" fill={c.lavender} />
            <Path d="M80 26l9-6M83 47h11M80 65l9 7" />
          </>
        ) : kind === "poll" ? (
          <>
            <Rect
              x={16}
              y={52}
              width={17}
              height={34}
              rx={3}
              fill={c.lavender}
            />
            <Rect x={43} y={33} width={17} height={53} rx={3} fill={c.purple} />
            <Rect x={70} y={13} width={17} height={73} rx={3} fill={c.yellow} />
            <Path d="M9 90h82" />
          </>
        ) : kind === "shield" ? (
          <>
            <Path
              d="M50 10L85 26l-3 33Q78 80 50 92Q22 80 18 59L15 26Z"
              fill={c.purple}
            />
            <Path
              d="M50 21L73 32l-2 25Q67 71 50 81Q33 71 29 57L27 32Z"
              fill={c.lavender}
            />
            <Path d="M36 49l10 11 20-24" fill="none" strokeWidth={6} />
          </>
        ) : kind === "dna" ? (
          <>
            <Path
              d="M23 9C23 45 77 51 77 91M77 9C77 45 23 51 23 91"
              fill="none"
              stroke={c.purple}
              strokeWidth={8}
            />
            {[19, 32, 50, 69, 81].map((y) => (
              <Line
                key={y}
                x1={y === 50 ? 38 : 25}
                y1={y}
                x2={y === 50 ? 62 : 75}
                y2={y}
                stroke={c.ink}
              />
            ))}
          </>
        ) : kind === "report" ? (
          <>
            <Circle cx={48} cy={51} r={32} fill={c.lavender} />
            <Path d="M50 48V12q34 0 36 35Z" fill={c.purple} />
            <Path d="M46 51l-9 32" />
            <Circle cx={50} cy={49} r={6} fill={c.yellow} />
          </>
        ) : kind === "export" ? (
          <>
            <Path
              d="M50 12v48m-16-16 16 16 16-16"
              fill="none"
              stroke={c.purple}
              strokeWidth={7}
            />
            <Path d="M18 64v22h65V64" fill={c.yellow} />
          </>
        ) : (
          <Path d="M58 7L22 53h25l-6 39 38-52H56Z" fill={c.yellow} />
        )}
        <Path
          d="M8 13l3-6 3 6 6 3-6 3-3 6-3-6-6-3Z"
          fill={c.yellow}
          strokeWidth={1.5}
        />
      </G>
    </Svg>
  );
}
export function VPHero({
  title,
  body,
  kind = "campus",
}: {
  title: string;
  body: string;
  kind?: VPArt;
}) {
  return (
    <View
      style={{
        backgroundColor: c.lavender,
        borderWidth: 1.5,
        borderColor: c.ink,
        borderRadius: 22,
        padding: 18,
        marginBottom: 22,
      }}
    >
      <View style={{ flexDirection: "row", gap: 15, alignItems: "center" }}>
        <TribeEntrance float>
          <VPSticker kind={kind} size={80} />
        </TribeEntrance>
        <View style={{ flex: 1, gap: 7 }}>
          <Text
            style={{
              fontFamily: f.bold,
              fontSize: 18,
              lineHeight: 24,
              color: c.ink,
            }}
          >
            {title}
          </Text>
          <Text
            style={{
              fontFamily: f.body,
              fontSize: 14,
              lineHeight: 22,
              color: c.ink,
            }}
          >
            {body}
          </Text>
        </View>
      </View>
    </View>
  );
}
export function CampusHero() {
  return (
    <View
      style={{
        backgroundColor: c.lavender,
        borderRadius: 22,
        borderWidth: 1.5,
        borderColor: c.ink,
        padding: 12,
        marginBottom: 20,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <VPSticker kind="campus" size={130} />
        <TribeEntrance float>
          <EntryMascot size={145} />
        </TribeEntrance>
      </View>
      <Text
        style={{
          fontFamily: f.bold,
          fontSize: 18,
          color: c.ink,
          textAlign: "center",
        }}
      >
        A campus worth showing up for.
      </Text>
    </View>
  );
}
export function EngagementChart({ values }: { values: number[] }) {
  const points = values
    .map(
      (v, i) =>
        `${24 + (i * 250) / (values.length - 1)},${155 - (v / Math.max(...values)) * 115}`,
    )
    .join(" ");
  const d = "M" + points.replace(/ /g, " L");
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`Illustrative engagement values: ${values.join(", ")}`}
    >
      <Svg
        width="100%"
        height={200}
        viewBox="0 0 300 200"
        accessible={false}
        aria-hidden
      >
        <Path
          d={d + " L274 165 L24 165Z"}
          fill={c.lavender}
          fillOpacity={0.45}
        />
        {[50, 105, 165].map((y) => (
          <Line key={y} x1={24} y1={y} x2={274} y2={y} stroke={c.line} />
        ))}
        <Path d={d} fill="none" stroke={c.purple} strokeWidth={3} />
        {values.map((v, i) => (
          <Circle
            key={i}
            cx={24 + (i * 250) / (values.length - 1)}
            cy={155 - (v / Math.max(...values)) * 115}
            r={4}
            fill={c.purple}
            stroke={c.ink}
          />
        ))}
        <ST x={24} y={190} fontSize={12} fill={c.ink}>
          Earlier
        </ST>
        <ST x={236} y={190} fontSize={12} fill={c.ink}>
          Today
        </ST>
      </Svg>
    </View>
  );
}
