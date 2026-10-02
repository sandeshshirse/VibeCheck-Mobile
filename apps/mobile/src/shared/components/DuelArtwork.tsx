import React from "react";
import Svg, {
  G,
  Path,
  Circle,
  Rect,
  Ellipse,
  Text as SvgText,
} from "react-native-svg";
import { colors as c } from "../theme/tokens";
import { TribeEntrance } from "./TribeArtwork";
export type DuelArt =
  | "swords"
  | "heart"
  | "mask"
  | "talk"
  | "question"
  | "film"
  | "rocket"
  | "people"
  | "mix"
  | "trophy"
  | "bulb"
  | "dice"
  | "star";
const ink = c.ink;
export function DuelSticker({
  name,
  size = 50,
}: {
  name: DuelArt;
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
        stroke={ink}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {name === "swords" && (
          <>
            <Path d="M13 8l9 2 39 39-10 10L12 20Z" fill="white" />
            <Path d="M67 8l-9 2-39 39 10 10 39-39Z" fill="white" />
            <Path
              d="m16 44 20 20M44 44l20 20"
              stroke={c.yellow}
              strokeWidth={9}
            />
            <Path d="m14 67 10-10m32 0 10 10" strokeWidth={8} />
          </>
        )}
        {name === "heart" && (
          <>
            <Path
              d="M40 67C-8 33 13 5 32 20l8 8 8-8C69 4 91 34 40 67Z"
              fill="#FF777D"
            />
            <Path d="m20 24-4 8" stroke="white" />
            <Path d="m65 8 3 5m-9-1 1-5" />
          </>
        )}
        {name === "talk" && (
          <>
            <Path
              d="M14 16q26-17 51 3 21 37-26 39L17 70l5-20Q2 36 14 16Z"
              fill={c.paper}
            />
            <Circle cx="27" cy="34" r="2" fill={ink} />
            <Circle cx="40" cy="34" r="2" fill={ink} />
            <Circle cx="53" cy="34" r="2" fill={ink} />
          </>
        )}
        {name === "question" && (
          <>
            <Circle cx="40" cy="36" r="27" fill={c.yellow} />
            <Path
              d="M31 27c0-15 28-10 18 4l-8 7v6"
              fill="none"
              strokeWidth={5}
            />
            <Circle cx="41" cy="54" r="2" fill={ink} />
          </>
        )}
        {name === "mask" && (
          <>
            <Path d="M15 23q25-14 51 0L60 55q-20 28-40 0Z" fill={c.purple} />
            <Path d="m14 23-5-12 17 7m39 5 5-12-17 7" fill={c.purple} />
            <Path
              d="M22 33q6-8 12 0-6 7-12 0Zm25 0q6-8 12 0-6 7-12 0Z"
              fill="white"
            />
            <Path d="M29 49q11 18 24-1Z" fill={c.yellow} />
          </>
        )}
        {name === "film" && (
          <>
            <Rect x="12" y="28" width="56" height="39" rx="5" fill="#AFD4E8" />
            <Path d="m9 20 53-11 4 14-53 11Z" fill={ink} />
            <Path
              d="m18 18 9 9m9-13 9 9m9-13 9 9"
              stroke="white"
              strokeWidth={6}
            />
            <Path d="m34 40 17 10-17 10Z" fill={c.yellow} />
          </>
        )}
        {name === "rocket" && (
          <>
            <Path
              d="M24 49q-12-11 2-23L47 8l20-2-2 20-20 23q-12 14-21 0Z"
              fill="#BADAEF"
            />
            <Path
              d="m26 26-16 3-5 23 20-10m24 0-2 18-20 10 5-24"
              fill={c.lavender}
            />
            <Circle cx="48" cy="25" r="7" fill={c.paper} />
            <Path d="m19 53-9 18 18-9" fill={c.yellow} />
          </>
        )}
        {name === "people" && (
          <>
            <Circle cx="26" cy="25" r="11" fill="#F8B7A4" />
            <Circle cx="54" cy="25" r="11" fill={c.lavender} />
            <Path
              d="M8 67V53c0-25 35-25 35 0v14Zm34 0V53c0-25 30-25 30 0v14Z"
              fill={c.purple}
            />
          </>
        )}
        {name === "mix" && (
          <>
            <Path d="M9 20h62M9 40h62M9 60h62" />
            <Circle cx="29" cy="20" r="7" fill={c.yellow} />
            <Circle cx="52" cy="40" r="7" fill={c.lavender} />
            <Circle cx="25" cy="60" r="7" fill={c.mint} />
          </>
        )}
        {name === "trophy" && (
          <>
            <Path d="M22 12h36v19q0 21-18 24-18-3-18-24Z" fill={c.yellow} />
            <Path
              d="M22 19H9v11q0 14 17 14m32-25h13v11q0 14-17 14"
              fill="none"
            />
            <Path d="M36 55v10H22v7h36v-7H44V55" fill={c.yellow} />
            <Path d="m28 17 0 13" stroke="white" />
            <Path d="m6 6 3 5m58 52 4 4" />
          </>
        )}
        {name === "bulb" && (
          <>
            <Path d="M24 39c-16-33 48-39 32 0l-8 13H32Z" fill={c.yellow} />
            <Path d="M30 53h20v6H30Zm2 6h16v6H32Z" fill={c.lavender} />
            <Path
              d="m35 48-5-14 9 6 10-6-5 14M9 25H3m70 0h5M16 8l-5-5m52 5 5-5M40 3V0"
              fill="none"
            />
          </>
        )}
        {name === "dice" && (
          <>
            <Path d="m6 28 22-13 23 13v29L28 70 6 56Z" fill={c.purple} />
            <Path d="m33 13 20-10 23 12v26L56 54 51 28Z" fill={c.lavender} />
            <Path d="m6 28 22 12 23-12M28 40v30m25-67 0 26 23-14" fill="none" />
            <G fill={c.yellow}>
              <Circle cx="18" cy="45" r="2" />
              <Circle cx="38" cy="44" r="2" />
              <Circle cx="38" cy="54" r="2" />
              <Circle cx="57" cy="18" r="2" />
              <Circle cx="67" cy="24" r="2" />
            </G>
          </>
        )}
        {name === "star" && (
          <Path
            d="m40 6 10 22 23 3-17 17 4 24-20-12-20 12 4-24L7 31l23-3Z"
            fill={c.yellow}
          />
        )}
      </G>
    </Svg>
  );
}
export function VSBurst({ size = 76 }: { size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      accessible={false}
      aria-hidden
    >
      <Path
        d="m50 3 8 18 16-12 1 20 21-3-11 18 13 10-19 7 5 20-18-7-10 20-9-18-17 11-1-19-20 2 10-17L3 44l19-5-5-19 19 8Z"
        fill="#FF777D"
        stroke={ink}
        strokeWidth="3"
      />
      <Path
        d="m28 34 9 33 19-33m18 4c-17-12-26 11-10 13 16 2 9 24-8 12"
        fill="none"
        stroke={ink}
        strokeWidth="11"
      />
      <Path
        d="m28 34 9 33 19-33m18 4c-17-12-26 11-10 13 16 2 9 24-8 12"
        fill="none"
        stroke={c.yellow}
        strokeWidth="6"
      />
    </Svg>
  );
}
function DuelPerson({ girl = false }: { girl?: boolean }) {
  return (
    <G
      stroke={ink}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path
        d="M12 161q3-44 43-51 32 1 42 50Z"
        fill={girl ? c.yellow : c.purple}
      />
      {girl && (
        <Path d="M26 100Q10 39 48 28q54-7 44 78l-19 21-46-6Z" fill={ink} />
      )}
      <Path d="M48 94v23q8 10 19 0V94" fill="#F0C39A" />
      <Ellipse cx="57" cy="73" rx="27" ry="35" fill="#F0C39A" />
      <Path
        d={
          girl
            ? "M29 65q-6-43 35-35 32 4 26 45-26-6-35-30-7 17-26 20Z"
            : "M27 63q-8-22 9-28-5-18 14-12 18-20 25-4 28-8 16 17 13 13-4 30-3-17-18-26-8 16-42 23Z"
        }
        fill={ink}
      />
      <Circle cx="47" cy="72" r="2" fill={ink} />
      <Circle cx="68" cy="72" r="2" fill={ink} />
      <Path d="m57 74-3 11h6m-12 8q10 8 19-2" fill="none" />
      {!girl && (
        <>
          <Path d="m35 116 21 15 22-17m-25 17v23m11-23v23" fill="none" />
          <Path d="m47 119-3 8m22-8 5 8" />
        </>
      )}
      <Path
        d="m80 133 11-25 9-18 13 8-4 15-8 25q-6 13-17 8"
        fill={girl ? c.yellow : c.purple}
      />
      <Path
        d="m97 96-5-11q-3-7 3-10l6 7-3-15q-1-6 4-6 5 0 6 12l3-12q4-5 7 0v16l6-9q5-1 5 5l-9 24Z"
        fill="#F0C39A"
      />
      <Path d="m104 80 14 5m-14 4 10 4" fill="none" />
    </G>
  );
}
export function DuelHero() {
  return (
    <TribeEntrance float>
      <Svg
        width="100%"
        height={174}
        viewBox="0 0 340 174"
        accessible={false}
        aria-hidden
      >
        <Rect
          x="2"
          y="2"
          width="336"
          height="170"
          rx="18"
          fill={c.yellow}
          stroke={ink}
          strokeWidth="2"
        />
        <G transform="translate(5 7)">
          <DuelPerson />
        </G>
        <G transform="translate(335 7) scale(-1 1)">
          <DuelPerson girl />
        </G>
        <G transform="translate(119 42)">
          <Path
            d="m50 0 8 18 16-12 1 20 21-3-11 18 13 10-19 7 5 20-18-7-10 20-9-18-17 11-1-19-20 2 10-17L3 41l19-5-5-19 19 8Z"
            fill="#FF777D"
            stroke={ink}
            strokeWidth="3"
          />
          <SvgText
            x="25"
            y="61"
            fontSize="38"
            fontWeight="900"
            fill={c.paper}
            stroke={ink}
            strokeWidth="1"
          >
            VS
          </SvgText>
        </G>
        <G fill={c.paper} stroke={ink} strokeWidth="2">
          <Path d="m15 28 3-7 3 7 7 3-7 3-3 7-3-7-7-3Zm96-4 3-7 3 7 7 3-7 3-3 7-3-7-7-3Zm207 5 3-7 3 7 7 3-7 3-3 7-3-7-7-3Z" />
          <Path d="m214 20-8 12h7l-2 11 11-17h-7l4-6Z" fill={c.yellow} />
          <Path d="m146 18 4-8m-1 18 7-2m65 116 5 9m-9-5-7 2" fill="none" />
        </G>
      </Svg>
    </TribeEntrance>
  );
}
