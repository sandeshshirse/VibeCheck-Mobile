import React, { useEffect, useRef, useState } from "react";
import {
  AppState,
  Easing,
  Animated,
  Pressable,
  Text,
  View,
  StyleSheet,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import Svg, { Path, Circle, Line } from "react-native-svg";
import { Action } from "./Primitives";
import { colors as c, fonts as f } from "../theme/tokens";
import { useLab } from "../../features/dna/state/LabState";
export type DNAWorld = {
  id: string;
  title: string;
  color: string;
  level?: number;
  progressLabel?: string;
};
const point = (r: number, a: number) => [
  160 + Math.cos(a) * r,
  150 + Math.sin(a) * r,
];
export function SpiderWeb({
  size = 280,
  seed = 0,
}: {
  size?: number;
  seed?: number;
}) {
  const spokes = 16;
  const outer = 126;
  const offset = seed * 0.17;
  const angles = Array.from(
    { length: spokes },
    (_, i) => (i * 2 * Math.PI) / spokes + offset,
  );
  const rings = Array.from({ length: 7 }, (_, i) => 25 + i * 17);
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 320 320"
      accessible={false}
      aria-hidden
    >
      <Circle
        cx={160}
        cy={150}
        r={137}
        fill="none"
        stroke={c.purple}
        strokeOpacity={0.18}
        strokeDasharray="2 6"
      />
      {angles.map((a, i) => {
        const [x, y] = point(outer, a);
        return (
          <Line
            key={i}
            x1={160}
            y1={150}
            x2={x}
            y2={y}
            stroke={c.purple}
            strokeOpacity={i % 4 === 0 ? 0.8 : 0.35}
            strokeWidth={i % 4 === 0 ? 1.4 : 0.8}
          />
        );
      })}
      {rings.map((r, index) => {
        let d = "";
        angles.forEach((a, i) => {
          const [x, y] = point(r, a);
          const next =
            angles[(i + 1) % spokes] + (i === spokes - 1 ? Math.PI * 2 : 0);
          const [nx, ny] = point(r, next);
          const [cx, cy] = point(r * 0.89, (a + next) / 2);
          if (i === 0) d += `M${x} ${y}`;
          d += `Q${cx} ${cy} ${nx} ${ny}`;
        });
        return (
          <Path
            key={r}
            d={d + "Z"}
            stroke={c.purple}
            strokeOpacity={0.32 + index * 0.055}
            strokeWidth={index % 3 === 0 ? 1.4 : 0.8}
            fill="none"
          />
        );
      })}
      {angles
        .filter((_, i) => i % 2 === 0)
        .map((a, i) => {
          const [x, y] = point(42 + ((i * 19 + seed * 11) % 82), a);
          return (
            <Circle
              key={i}
              cx={x}
              cy={y}
              r={i % 3 === 0 ? 3 : 2}
              fill={c.purple}
            />
          );
        })}
      <Circle
        cx={160}
        cy={150}
        r={9}
        fill={c.yellow}
        stroke={c.ink}
        strokeWidth={1.4}
      />
      <Circle cx={160} cy={150} r={3} fill={c.ink} />
    </Svg>
  );
}
export function DNACard({
  worlds,
  onSelect,
  owner = "my",
  size = 280,
  seed = 0,
}: {
  worlds: DNAWorld[];
  onSelect?: (id: string) => void;
  owner?: string;
  size?: number;
  seed?: number;
}) {
  const focused = useIsFocused();
  const breath = useRef(new Animated.Value(0)).current;
  const [expanded, setExpanded] = useState(false);
  const { reduced } = useLab();
  const lastTap = useRef(0);
  const held = useRef(false);
  const fade = useRef(new Animated.Value(0)).current;
  const reveal = () => setExpanded(true);
  useEffect(() => {
    Animated.timing(fade, {
      toValue: expanded ? 1 : 0,
      duration: reduced ? 0 : 260,
      useNativeDriver: true,
    }).start();
  }, [expanded, reduced, fade]);
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    const start = () => {
      loop?.stop();
      breath.setValue(0);
      if (reduced || !focused || AppState.currentState === "background") return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(breath, {
            toValue: 1,
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(breath, {
            toValue: 0,
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
    };
    start();
    const sub = AppState.addEventListener("change", start);
    return () => {
      loop?.stop();
      sub.remove();
    };
  }, [reduced, focused, breath]);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Reveal ${owner} DNA categories`}
        accessibilityHint="Long press or double tap. A Reveal categories button is also available below."
        accessibilityState={{ expanded }}
        onLongPress={() => {
          held.current = true;
          reveal();
        }}
        delayLongPress={500}
        onAccessibilityTap={reveal}
        onPress={(event) => {
          if (held.current) {
            held.current = false;
            lastTap.current = 0;
            return;
          }
          if ((event.nativeEvent as any).detail === 0) {
            reveal();
            return;
          }
          const now = Date.now();
          if (now - lastTap.current < 320) {
            reveal();
            lastTap.current = 0;
          } else lastTap.current = now;
        }}
        style={{ alignItems: "center" }}
      >
        <Animated.View
          style={{
            opacity: breath.interpolate({
              inputRange: [0, 1],
              outputRange: [0.86, 1],
            }),
            transform: [
              {
                scale: breath.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.015],
                }),
              },
            ],
          }}
        >
          <SpiderWeb size={size} seed={seed} />
        </Animated.View>
      </Pressable>
      <Text style={s.hint}>Hold or double-tap to explore this web.</Text>
      <Action
        label={
          expanded
            ? `Hide ${owner} DNA categories`
            : `Show ${owner} DNA categories`
        }
        onPress={() => setExpanded(!expanded)}
        style={s.reveal}
      >
        <Text style={s.link}>
          {expanded ? "Hide categories ↑" : "Reveal categories ↓"}
        </Text>
      </Action>
      {expanded && (
        <Animated.View style={{ opacity: fade, gap: 9, marginTop: 12 }}>
          {worlds.map((world) =>
            onSelect ? (
              <Action
                key={world.id}
                label={`Open ${world.title} in DNA web`}
                onPress={() => onSelect(world.id)}
                style={[s.world, { backgroundColor: world.color }]}
              >
                <Text style={s.name}>{world.title}</Text>
                <Text style={s.level}>
                  {world.progressLabel ??
                    (world.level === undefined
                      ? "Explore →"
                      : ["Just curious", "Into it", "My thing"][world.level])}
                </Text>
              </Action>
            ) : (
              <View
                key={world.id}
                style={[s.world, { backgroundColor: world.color }]}
              >
                <Text style={s.name}>{world.title}</Text>
                <Text style={s.level}>
                  {world.progressLabel ??
                    (world.level === undefined
                      ? "Interest"
                      : ["Just curious", "Into it", "My thing"][world.level])}
                </Text>
              </View>
            ),
          )}
          <Text style={s.hint}>
            A playful interest map. Not a personality or compatibility score.
          </Text>
        </Animated.View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  hint: {
    fontFamily: f.body,
    fontSize: 11,
    color: c.ink,
    lineHeight: 17,
    textAlign: "center",
  },
  reveal: { minHeight: 44, justifyContent: "center", alignItems: "center" },
  link: { fontFamily: f.bold, fontSize: 12, color: c.ink },
  world: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 13,
    padding: 13,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  name: { fontFamily: f.bold, fontSize: 14, color: c.ink },
  level: { fontFamily: f.body, fontSize: 12, color: c.ink },
});
