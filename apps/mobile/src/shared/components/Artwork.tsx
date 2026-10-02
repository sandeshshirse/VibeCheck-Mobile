import React from "react";
import Svg, { Path, Circle, Ellipse, Rect, G } from "react-native-svg";
import { colors } from "../theme/tokens";
export type IconName =
  | "star"
  | "bolt"
  | "heart"
  | "spark"
  | "menu"
  | "settings"
  | "edit"
  | "arrow"
  | "close"
  | "home"
  | "search"
  | "tribes"
  | "chat"
  | "profile"
  | "dna"
  | "tag"
  | "share"
  | "check"
  | "moon"
  | "back";
const paths: Record<IconName, string> = {
  star: "M12 2l2.8 6.3 6.8.7-5.1 4.6 1.4 6.7-5.9-3.5-5.9 3.5 1.4-6.7L2.4 9l6.8-.7Z",
  bolt: "M13 2 4 14h7l-1 8 10-13h-7Z",
  heart: "M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 4 1 9 8 15 7-6 12-11 8-15Z",
  spark: "M12 2c0 7-3 10-10 10 7 0 10 3 10 10 0-7 3-10 10-10-7 0-10-3-10-10Z",
  menu: "M4 6h16M4 12h12M4 18h16",
  settings:
    "M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1Z M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0",
  edit: "m14 4 6 6M4 20l1-6L16 3l5 5-11 11Z",
  back: "M19 12H5m6-6-6 6 6 6",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  close: "m6 6 12 12M6 18 18 6",
  home: "m3 10 9-7 9 7v11h-6v-7H9v7H3Z",
  search: "M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0m-2 5 6 6",
  tribes:
    "M9 7a3 3 0 1 0-6 0 3 3 0 1 0 6 0m12 0a3 3 0 1 0-6 0 3 3 0 1 0 6 0M2 21v-4c0-5 10-5 10 0v4m0-6c2-3 10-3 10 2v4",
  chat: "M3 4h18v13H9l-6 4Z M7 9h10M7 13h6",
  profile: "M16 6a4 4 0 1 0-8 0 4 4 0 1 0 8 0M4 22v-4c0-7 16-7 16 0v4",
  dna: "M5 2c0 9 14 11 14 20M19 2c0 9-14 11-14 20M6 5h12M8 9h8M8 15h8M6 19h12",
  tag: "M3 3h9l9 9-9 9-9-9Z M8 7h.01",
  share: "M12 16V3m-5 5 5-5 5 5M4 13v8h16v-8",
  check: "m4 12 5 5L20 6",
  moon: "M19 17A9 9 0 0 1 7 5 9 9 0 1 0 19 17Z",
};
export function Icon({
  name,
  size = 24,
  color = colors.ink,
  fill = "none",
  stroke = 1.8,
}: {
  name: IconName;
  size?: number;
  color?: string;
  fill?: string;
  stroke?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden
      accessible={false}
    >
      <Path
        d={paths[name]}
        fill={fill}
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function Avatar({
  variant = 0,
  size = 124,
}: {
  variant?: number;
  size?: number;
}) {
  if (variant >= 3)
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
        <StudentAvatar size={100} variant={variant - 3} />
        {variant % 3 === 0 && (
          <G fill="none" stroke={colors.ink} strokeWidth="2">
            <Circle cx="41" cy="41" r="8" />
            <Circle cx="60" cy="41" r="8" />
            <Path d="M49 41h3" />
          </G>
        )}
        {variant % 3 === 1 && (
          <Path
            d="M26 28c1-20 48-20 48 0h10v7H28Z"
            fill={colors.mint}
            stroke={colors.ink}
            strokeWidth="2"
          />
        )}
        {variant % 3 === 2 && (
          <G fill="none" stroke={colors.purple} strokeWidth="5">
            <Path d="M25 47V34c0-30 50-30 50 0v13" />
          </G>
        )}
      </Svg>
    );
  const shirt = [colors.yellow, colors.mint, colors.lavender][variant % 3];
  return (
    <Svg width={size} height={size} viewBox="0 0 160 160" accessible={false}>
      <Circle
        cx="80"
        cy="80"
        r="77"
        fill={colors.lavender}
        stroke={colors.ink}
        strokeWidth="2"
      />
      <Path
        d="M25 137c3-29 25-43 55-43 32 0 51 18 57 44-35 26-78 27-112-1Z"
        fill={shirt}
        stroke={colors.ink}
        strokeWidth="2"
      />
      <Path
        d="M43 95c-15-41 0-72 31-73 39-8 58 21 43 72l-17 17H58Z"
        fill={colors.ink}
      />
      <Path
        d="M69 89v19c3 11 22 11 26 0V86"
        fill="#D9A276"
        stroke={colors.ink}
        strokeWidth="2"
      />
      <Ellipse
        cx="80"
        cy="65"
        rx="29"
        ry="35"
        fill="#F0C39A"
        stroke={colors.ink}
        strokeWidth="2"
      />
      <Path
        d="M48 54c6-34 55-44 66-1-19-1-32-8-39-19-1 13-12 21-27 20Z"
        fill={colors.ink}
      />
      <Path
        d="m62 60 9-2m19 0 9 2M79 65l-3 13h6m-12 6c7 7 15 7 21 0"
        stroke={colors.ink}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx="68" cy="67" r="2.3" fill={colors.ink} />
      <Circle cx="94" cy="67" r="2.3" fill={colors.ink} />
      <Ellipse cx="61" cy="77" rx="5" ry="3" fill="#E8A484" />
      <Ellipse cx="101" cy="77" rx="5" ry="3" fill="#E8A484" />
      <Path
        d="m56 113 7 37m41-37-7 37M73 122l7 9 9-9"
        stroke={colors.ink}
        strokeWidth="2"
        fill="none"
      />
      <G fill={colors.yellow} stroke={colors.ink} strokeWidth="1.5">
        <Path d="m131 39 3-7 3 7 7 3-7 3-3 7-3-7-7-3Z" />
        <Path d="m26 74 2-5 2 5 5 2-5 2-2 5-2-5-5-2Z" />
      </G>
      <Circle cx="18" cy="107" r="3" fill={colors.ink} />
      <Circle cx="126" cy="17" r="2" fill={colors.ink} />
    </Svg>
  );
}
export function Scribble() {
  return (
    <Svg width="82" height="12" viewBox="0 0 82 12" accessible={false}>
      <Path
        d="M2 7Q25 1 77 5M9 11q30-6 65-2"
        stroke={colors.ink}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function StudentAvatar({
  variant = 0,
  size = 72,
}: {
  variant?: number;
  size?: number;
}) {
  const palette = [colors.lavender, colors.mint, colors.yellow, "#F3D6BA"];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <Circle
        cx={50}
        cy={50}
        r={47}
        fill={palette[variant % 4]}
        stroke={colors.ink}
        strokeWidth={1.5}
      />
      <Path
        d="M17 91Q19 65 50 65Q81 65 83 91"
        fill={variant % 2 ? colors.lavender : colors.yellow}
        stroke={colors.ink}
        strokeWidth={1.5}
      />
      {variant % 2 === 0 && (
        <Path d="M26 65V40Q24 10 50 14Q78 13 75 43V72Z" fill={colors.ink} />
      )}
      <Ellipse
        cx={50}
        cy={43}
        rx={22}
        ry={27}
        fill="#F0BF93"
        stroke={colors.ink}
        strokeWidth={1.2}
      />
      <Path
        d={
          variant === 1
            ? "M28 35Q23 15 43 15Q56 8 72 21L72 39Q54 27 28 35"
            : variant === 3
              ? "M28 37Q22 14 46 13Q67 9 74 30L70 39Q57 24 28 37"
              : "M28 39Q25 18 49 16Q74 17 73 39Q57 37 51 24Q44 37 28 39"
        }
        fill={colors.ink}
      />
      <Path
        d="M40 44h.1M61 44h.1"
        stroke={colors.ink}
        strokeWidth={3}
        strokeLinecap="round"
      />
      {variant === 1 && (
        <G fill="none" stroke={colors.ink} strokeWidth={1.7}>
          <Rect x={32} y={38} width={16} height={13} rx={4} />
          <Rect x={53} y={38} width={16} height={13} rx={4} />
          <Path d="M48 42h5" />
        </G>
      )}
      <Path
        d="M46 58q5 5 10 0M50 46l-2 7h4"
        stroke={colors.ink}
        fill="none"
        strokeWidth={1.3}
        strokeLinecap="round"
      />
      <Circle cx={33} cy={54} r={3} fill="#D98974" opacity={0.5} />
      <Circle cx={67} cy={54} r={3} fill="#D98974" opacity={0.5} />
      <Path
        d="m40 71 10 9 10-9M25 81v10M75 81v10"
        fill="none"
        stroke={colors.ink}
        strokeWidth={1.4}
      />
      <Path
        d="m83 13 2 5 5 1-4 3 1 5-4-3-5 3 1-5-4-3 5-1Z"
        fill={colors.yellow}
        stroke={colors.ink}
      />
    </Svg>
  );
}
