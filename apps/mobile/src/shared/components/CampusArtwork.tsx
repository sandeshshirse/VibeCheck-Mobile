import React from "react";
import { View, Text } from "react-native";
import Svg, { Path, Rect, Circle, Line, G, Text as ST } from "react-native-svg";
import { colors as c, fonts as f } from "../theme/tokens";
import { TribeEntrance } from "./TribeArtwork";
export function SchoolDoodle({ size = 300 }: { size?: number }) {
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="School doodle with clock tower, yellow flag, trees, clouds and stars"
    >
      <Svg
        width="100%"
        height={size * 0.68}
        viewBox="0 0 360 245"
        accessible={false}
        aria-hidden
      >
        <G
          stroke={c.ink}
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M38 205Q105 202 180 205T330 205" fill="none" />
          <Path d="M81 117L128 101V202H81Z" fill={c.paper} />
          <Path d="M230 101L278 118V202H230Z" fill={c.paper} />
          <Path
            d="M76 117L80 110H128V121Z M232 110H280L285 119H232Z"
            fill="#6F7770"
          />
          <Path d="M146 79H213V205H146Z" fill={c.paper} />
          <Path d="M137 78L181 43L223 78Z" fill="#6F7770" />
          <Path d="M180 43V21" fill="none" />
          <Path d="M181 22L207 26L199 32L180 30Z" fill={c.yellow} />
          <Circle cx={180} cy={104} r={16} fill={c.white} />
          <Path d="M180 94V105l8 4" fill="none" />
          {[90, 110, 242, 262].map((x) => (
            <G key={x}>
              {[132, 153, 174].map((y) => (
                <Rect
                  key={y}
                  x={x}
                  y={y}
                  width={9}
                  height={13}
                  rx={1}
                  fill="#6F7770"
                />
              ))}
            </G>
          ))}
          {[155, 193].map((x) => (
            <G key={x}>
              {[133, 154, 175].map((y) => (
                <Rect
                  key={y}
                  x={x}
                  y={y}
                  width={11}
                  height={12}
                  rx={1}
                  fill="#6F7770"
                />
              ))}
            </G>
          ))}
          <Path d="M170 205v-31q10-9 21 0v31Z" fill={c.lavender} />
          <Path d="M181 178V201 M139 207H221 M149 215H213" fill="none" />
          {[49, 307].map((x, i) => (
            <G key={x}>
              <Path d={`M${x} 197v-42`} fill="none" />
              <Path
                d={`M${x - 11} 172q-14-9-3-22q-6-18 12-21q19 2 16 21q16 15-1 24q-12 8-24-2Z`}
                fill="#7DA753"
              />
              <Path d={`M${x} 168l-8-8m8 4 7-9`} fill="none" />
              <Path
                d={`M${x - 23} 204q-2-17 12-15q6-11 14 0q17-6 19 15Z`}
                fill="#9ABC64"
              />
            </G>
          ))}
          <Path
            d="M68 54q-9-16-22-3q-16-4-16 9h46q3-8-8-6Z M301 55q-9-17-23-4q-15-3-14 9h49q0-7-12-5Z"
            fill={c.white}
          />
          <Path
            d="M34 99l4-10 4 10 10 4-10 4-4 10-4-10-10-4Z M323 92l4-10 4 10 10 4-10 4-4 10-4-10-10-4Z"
            fill={c.yellow}
          />
          <Path
            d="M97 79l3-5 3 5 5 3-5 3-3 5-3-5-5-3Z M257 81l3-5 3 5 5 3-5 3-3 5-3-5-5-3Z"
            fill={c.lavender}
          />
        </G>
      </Svg>
    </View>
  );
}
export function SchoolHero({
  title = "Your campus. Your vibe.",
  body = "Make a home for your college community.",
}: {
  title?: string;
  body?: string;
}) {
  return (
    <View style={{ marginBottom: 22 }}>
      <TribeEntrance float>
        <SchoolDoodle />
      </TribeEntrance>
      <Text
        style={{
          fontFamily: f.bold,
          fontSize: 23,
          color: c.ink,
          textAlign: "center",
          marginTop: 4,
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
          textAlign: "center",
          marginTop: 9,
        }}
      >
        {body}
      </Text>
    </View>
  );
}
export function CampusFlag() {
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Purple VibeCheck flag with celebration stars"
    >
      <TribeEntrance float>
        <Svg
          width="100%"
          height={220}
          viewBox="0 0 320 220"
          accessible={false}
          aria-hidden
        >
          <G stroke={c.ink} strokeWidth={3} strokeLinejoin="round">
            <Path d="M85 192V33" />
            <Circle cx={85} cy={29} r={8} fill={c.yellow} />
            <Path
              d="M89 39q40-12 78 2t77-5l-15 30 17 31q-40 16-77 0t-80-1Z"
              fill={c.purple}
            />
            <ST x={151} y={82} fontSize={40} fontWeight="bold" fill={c.yellow}>
              VC
            </ST>
            <Path
              d="M64 194q-4-24 15-20q11-25 28-7q22-9 24 27Z"
              fill="#9ABC64"
            />
            <Path d="M45 198h195" />
            {[40, 268, 206].map((x, i) => (
              <Path
                key={x}
                d={`M${x} ${45 + i * 43}l4-8 4 8 8 4-8 4-4 8-4-8-8-4Z`}
                fill={c.yellow}
              />
            ))}
          </G>
        </Svg>
      </TribeEntrance>
    </View>
  );
}
export function CampusMark({
  preset = "shield",
  icon = "shield",
  primary = c.purple,
  accent = c.yellow,
  size = 74,
  label = "Community mark",
}: {
  preset?: string;
  icon?: string;
  primary?: string;
  accent?: string;
  size?: number;
  label?: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      accessibilityLabel={label}
    >
      <G
        stroke={c.ink}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon === "heart" ? (
          <Path
            d="M50 83L14 48C-2 13 40 8 50 29C62 8 102 13 86 48Z"
            fill={primary}
          />
        ) : icon === "bolt" ? (
          <Path d="M58 9L21 52h25l-8 39 42-52H56Z" fill={primary} />
        ) : icon === "peace" ? (
          <>
            <Circle cx={50} cy={50} r={39} fill={primary} />
            <Path d="M50 16v71m0-37L20 76m30-26 30 26" stroke={accent} />
          </>
        ) : preset === "book" ? (
          <>
            <Path
              d="M50 24Q28 10 12 24v57q20-11 38 0q18-11 38 0V24Q68 10 50 24Z"
              fill={primary}
            />
            <Path
              d="M50 25v55M22 32l18 5M60 37l17-5M22 49l18 4M60 53l17-4"
              stroke={accent}
            />
          </>
        ) : preset === "torch" ? (
          <>
            <Path d="M40 48h20l-6 43h-9Z" fill={accent} />
            <Path
              d="M50 10C30 30 69 28 40 49C75 53 80 31 58 20q3 20-8 18Z"
              fill={primary}
            />
          </>
        ) : preset === "tree" ? (
          <>
            <Circle cx={50} cy={40} r={31} fill={primary} />
            <Path
              d="M50 20v68m0-36L33 37m17 7 19-18M27 91h46"
              stroke={accent}
            />
          </>
        ) : preset === "columns" ? (
          <>
            <Path d="M11 32L50 9l39 23Z M9 87h82v7H9Z" fill={primary} />
            {[20, 45, 70].map((x) => (
              <Rect key={x} x={x} y={39} width={10} height={44} fill={accent} />
            ))}
          </>
        ) : preset === "laurel" ? (
          <>
            <Path
              d="M27 17Q-1 49 30 83M73 17q28 32-3 66"
              fill="none"
              stroke={primary}
              strokeWidth={6}
            />
            {[26, 42, 60].map((y) => (
              <G key={y}>
                <Path d={`M18 ${y}l-7-7m70 7 8-7`} stroke={primary} />
              </G>
            ))}
            <ST
              x={50}
              y={63}
              textAnchor="middle"
              fontWeight="bold"
              fontSize={40}
              fill={primary}
            >
              A
            </ST>
          </>
        ) : preset === "lion" ? (
          <>
            <Path
              d="M50 9l12 10 16 2 3 18 9 14-11 14-2 17-19 2-10 8-12-9-18-2-3-16-9-13 11-16 2-15 16-2Z"
              fill={primary}
            />
            <Circle cx={49} cy={51} r={25} fill={accent} />
            <Path
              d="M34 43h7m14 0h7M45 56h10l-5 8Z M38 67q12 12 23 0"
              fill="none"
            />
          </>
        ) : (
          <>
            <Path
              d="M50 6L87 22l-4 39Q76 84 50 95Q24 84 17 61L13 22Z"
              fill={primary}
            />
            <Path
              d="M50 18L75 29l-3 29Q69 73 50 82Q31 73 28 58L25 29Z"
              fill="none"
              stroke={accent}
            />
            <ST
              x={50}
              y={60}
              textAnchor="middle"
              fontSize={27}
              fontWeight="bold"
              fill={accent}
            >
              VC
            </ST>
          </>
        )}
      </G>
    </Svg>
  );
}
