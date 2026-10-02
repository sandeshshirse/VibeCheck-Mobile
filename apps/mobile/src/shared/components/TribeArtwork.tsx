import React, { useEffect, useRef } from "react";
import { Animated, AppState, Easing } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import Svg, { Path, Circle, Rect } from "react-native-svg";
import { useLab } from "../../features/dna/state/LabState";
import { TribeId } from "../../features/tribes/data/tribes";
import { colors as c } from "../theme/tokens";
const paths: Record<TribeId, string> = {
  travel:
    "M14 72 40 22 62 58 73 37 92 72Z M30 42 40 22 50 40 M22 83h66 M66 18l18 9-18 8Z M66 18v29",
  movies:
    "M18 28h66v56H18Z M18 28l5-17 65 17 M32 17l8 16 M53 22l8 16 M74 26l8 16 M44 44l20 12-20 12Z",
  study:
    "M50 30c-11-12-28-11-35-6v54c12-6 25-3 35 6 10-9 23-12 35-6V24c-7-5-24-6-35 6Z M50 30v54 M24 39l17 4 M24 50l17 4 M59 43l17-4 M59 54l17-4",
  gossip:
    "M12 20h61v42H36L20 77V62h-8Z M32 71h51V34 M25 34h35 M25 45h23 M69 71l13 11V71",
  coding:
    "M12 21h76v49H12Z M4 83h92l-8-13H12Z M38 35 28 45 38 55 M62 35l10 10-10 10 M54 32 46 58",
  sports:
    "M20 35c9-9 17-4 30-4s21-5 30 4c10 12 15 38 4 41-8 3-16-14-23-14H39c-7 0-15 17-23 14-11-3-6-29 4-41Z M26 44v16 M18 52h16 M65 48h.01 M76 56h.01",
};
export function TribeDoodle({ id, size = 84 }: { id: TribeId; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <Circle cx="51" cy="49" r="43" fill={c.yellow} />
      <Path
        d={paths[id]}
        fill={c.paper}
        stroke={c.ink}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M8 10l3 7 7 1-6 5 1 7-6-4-6 4 1-7-5-5 7-1Z"
        fill={c.lavender}
        stroke={c.ink}
        strokeWidth="1.5"
      />
    </Svg>
  );
}
export function TribeEntrance({
  children,
  index = 0,
  float = false,
}: {
  children: React.ReactNode;
  index?: number;
  float?: boolean;
}) {
  const { reduced } = useLab(),
    focused = useIsFocused();
  const v = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const wave = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.timing(v, {
      toValue: 1,
      duration: reduced ? 0 : 340,
      delay: reduced ? 0 : index * 45,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    a.start();
    return () => a.stop();
  }, [reduced, v, index]);
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    const start = () => {
      loop?.stop();
      wave.setValue(0);
      if (reduced || !float || !focused || AppState.currentState !== "active")
        return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(wave, {
            toValue: 1,
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(wave, {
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
  }, [reduced, float, focused, wave]);
  return (
    <Animated.View
      style={{
        opacity: v,
        transform: [
          {
            translateY: reduced
              ? 0
              : float
                ? wave.interpolate({ inputRange: [0, 1], outputRange: [0, -5] })
                : v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}
