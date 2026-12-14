import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { colors } from "../theme";
import { Bunny } from "./Bunny";
import type { Food, Species } from "../lib/mascots";
import { FoodIcon, MascotArt } from "./MascotArt";
import { GROWER_RATIO, Grower } from "./FocusGrowers";

export type ScenePhase = "idle" | "running" | "paused" | "harvest";

/**
 * Odak sahnesi: şu anki arkadaş kendi yiyeceğini büyütür, süre ilerledikçe büyür.
 * Tavşan: sulama kabıyla filizi sular → havuç. Diğerleri için FocusGrowers.tsx'e bak
 * (meşe ağacı, bambu + yağmur, arı kovanı + bal kavanozu, elma ağacı + güneş, böğürtlen + kelebek, okaliptüs + rüzgâr).
 * Süre bitince (harvest) bitki kaybolur, yerinden arkadaşın yiyeceği fırlar.
 * `size`: sahnenin kare boyutu, `growth`: 0..1
 */
export function FocusScene({
  size,
  growth,
  phase,
  species = "rabbit",
  food = "carrot",
}: {
  size: number;
  growth: number;
  phase: ScenePhase;
  species?: Species;
  food?: Food;
}) {
  const D = size;
  const pour = useRef(new Animated.Value(0)).current;
  const drops = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];
  const harvest = useRef(new Animated.Value(0)).current;
  const isRabbit = species === "rabbit";
  const watering = phase === "running" && isRabbit;

  // Sulama kabı ileri geri eğilir, damlalar düşer
  useEffect(() => {
    if (!watering) {
      pour.stopAnimation();
      Animated.timing(pour, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
      drops.forEach((d) => d.setValue(0));
      return;
    }
    const tilt = Animated.loop(
      Animated.sequence([
        Animated.timing(pour, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(900),
        Animated.timing(pour, {
          toValue: 0.35,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    const falls = drops.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 260),
          Animated.timing(d, {
            toValue: 1,
            duration: 780,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(d, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    tilt.start();
    falls.forEach((f) => f.start());
    return () => {
      tilt.stop();
      falls.forEach((f) => f.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watering]);

  // Hasat: yiyecek zıplayarak çıkar
  useEffect(() => {
    if (phase !== "harvest") {
      harvest.setValue(0);
      return;
    }
    Animated.spring(harvest, {
      toValue: 1,
      useNativeDriver: true,
      friction: 4,
      tension: 60,
    }).start();
  }, [phase, harvest]);

  const g = Math.max(0, Math.min(1, growth));
  const sproutW = D * 0.36;
  const sproutH = D * 0.5;
  const canSize = D * 0.27;
  const groundY = D * 0.8;

  return (
    <View style={{ width: D, height: D }}>
      {/* Toprak */}
      <View
        style={[
          styles.ground,
          {
            top: groundY - D * 0.05,
            width: D * 0.92,
            left: D * 0.04,
            height: D * 0.14,
            borderRadius: D,
          },
        ]}
      />

      {/* Pofuduk */}
      <View
        style={{
          position: "absolute",
          left: D * 0.02,
          top: groundY - D * 0.58,
        }}
      >
        {species === "rabbit" ? (
          <Bunny
            size={D * 0.46}
            mood={
              phase === "harvest"
                ? "happy"
                : phase === "paused"
                  ? "sleepy"
                  : "idle"
            }
          />
        ) : (
          <MascotArt species={species} size={D * 0.46} />
        )}
      </View>

      {/* Tavşan dışındakiler: kendi yiyeceğini büyüten sahne */}
      {!isRabbit && (
        <Animated.View
          style={{
            position: "absolute",
            left: D * 0.48,
            top: groundY + D * 0.035 - D * 0.48 * GROWER_RATIO,
            opacity: harvest.interpolate({
              inputRange: [0, 0.4],
              outputRange: [1, 0],
              extrapolate: "clamp",
            }),
          }}
        >
          <Grower
            species={species as Exclude<Species, "rabbit">}
            growth={g}
            active={phase === "running"}
            width={D * 0.48}
          />
        </Animated.View>
      )}

      {/* Filiz */}
      {isRabbit && (
        <Animated.View
          style={{
            position: "absolute",
            left: D * 0.5,
            top: groundY - sproutH + D * 0.03,
            width: sproutW,
            height: sproutH,
            opacity: harvest.interpolate({
              inputRange: [0, 0.4],
              outputRange: [1, 0],
              extrapolate: "clamp",
            }),
          }}
        >
          <Sprout width={sproutW} height={sproutH} growth={g} />
        </Animated.View>
      )}

      {/* Yiyecek (hasat) */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: D * 0.5 + sproutW / 2 - D * 0.15,
          top: groundY - D * 0.4,
          opacity: harvest,
          transform: [
            {
              translateY: harvest.interpolate({
                inputRange: [0, 1],
                outputRange: [D * 0.18, 0],
              }),
            },
            {
              scale: harvest.interpolate({
                inputRange: [0, 1],
                outputRange: [0.3, 1],
              }),
            },
            {
              rotate: harvest.interpolate({
                inputRange: [0, 1],
                outputRange: ["-25deg", "12deg"],
              }),
            },
          ],
        }}
      >
        <FoodIcon food={food} size={D * 0.3} />
      </Animated.View>

      {/* Sulama kabı + damlalar */}
      {phase !== "harvest" && isRabbit && (
        <>
          <Animated.View
            style={{
              position: "absolute",
              left: D * 0.68 - canSize * 0.95,
              top: groundY - D * 0.44,
              width: canSize,
              height: canSize,
              transform: [
                { translateX: canSize * 0.3 },
                {
                  rotate: pour.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0deg", "32deg"],
                  }),
                },
                { translateX: -canSize * 0.3 },
              ],
            }}
          >
            <WateringCan size={canSize} />
          </Animated.View>
          {drops.map((d, i) => (
            <Animated.View
              key={i}
              style={{
                position: "absolute",
                left: D * 0.68 - D * 0.018 + (i - 1) * D * 0.03,
                top: groundY - D * 0.3,
                opacity: d.interpolate({
                  inputRange: [0, 0.1, 0.85, 1],
                  outputRange: [0, 1, 1, 0],
                }),
                transform: [
                  {
                    translateY: d.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, D * 0.22],
                    }),
                  },
                ],
              }}
            >
              <Svg width={D * 0.035} height={D * 0.05} viewBox="0 0 10 14">
                <Path
                  d="M5 0 C5 0 0 7 0 9.5 A5 5 0 0 0 10 9.5 C10 7 5 0 5 0 Z"
                  fill={colors.sky}
                />
              </Svg>
            </Animated.View>
          ))}
        </>
      )}
    </View>
  );
}

/** Büyüyen filiz: tohum → iki yaprak → daha uzun, daha çok yaprak */
function Sprout({
  width,
  height,
  growth,
}: {
  width: number;
  height: number;
  growth: number;
}) {
  const W = 100;
  const H = 140;
  const base = 128;
  const stem = 8 + growth * 92; // gövde boyu
  const top = base - stem;
  const leaf = 0.45 + growth * 0.75; // üst yaprak ölçeği
  const leafColor = "#6CBF7A";
  const leafDark = "#58A867";
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${W} ${H}`}>
      {/* tohum kabarığı */}
      <Ellipse cx={50} cy={base + 4} rx={18} ry={6} fill="#B9825A" />
      {/* gövde */}
      <Path
        d={`M50 ${base} C48 ${base - stem * 0.4} 52 ${base - stem * 0.7} 50 ${top}`}
        stroke={leafDark}
        strokeWidth={4}
        strokeLinecap="round"
        fill="none"
      />
      {/* orta yapraklar (yarıdan sonra) */}
      {growth > 0.45 && (
        <G opacity={Math.min(1, (growth - 0.45) * 3)}>
          <Path
            d={`M50 ${base - stem * 0.45} C38 ${base - stem * 0.45 - 4} 30 ${base - stem * 0.45 - 14} 28 ${base - stem * 0.45 - 20} C40 ${base - stem * 0.45 - 20} 48 ${base - stem * 0.45 - 10} 50 ${base - stem * 0.45} Z`}
            fill={leafColor}
          />
          <Path
            d={`M50 ${base - stem * 0.6} C62 ${base - stem * 0.6 - 4} 70 ${base - stem * 0.6 - 14} 72 ${base - stem * 0.6 - 20} C60 ${base - stem * 0.6 - 20} 52 ${base - stem * 0.6 - 10} 50 ${base - stem * 0.6} Z`}
            fill={leafColor}
          />
        </G>
      )}
      {/* tepe yaprakları */}
      <G transform={`translate(50 ${top}) scale(${leaf})`}>
        <Path
          d="M0 0 C-6 -2 -18 -8 -22 -20 C-10 -20 -2 -12 0 0 Z"
          fill={leafColor}
        />
        <Path d="M0 0 C6 -2 18 -8 22 -20 C10 -20 2 -12 0 0 Z" fill={leafDark} />
        {growth > 0.8 && (
          <Path
            d="M0 0 C-3 -8 -3 -18 0 -28 C3 -18 3 -8 0 0 Z"
            fill={leafColor}
          />
        )}
      </G>
      {/* çiçek tomurcuğu (sona doğru) */}
      {growth > 0.9 && (
        <Circle cx={50} cy={top - 22 * leaf} r={4} fill="#FFD36B" />
      )}
    </Svg>
  );
}

function WateringCan({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      {/* sap */}
      <Path
        d="M14 22 C10 8 34 8 32 22"
        stroke="#4E9CCB"
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
      {/* gövde */}
      <Rect x={8} y={20} width={30} height={26} rx={7} fill={colors.sky} />
      <Rect
        x={12}
        y={26}
        width={10}
        height={4}
        rx={2}
        fill="#FFFFFF"
        opacity={0.6}
      />
      {/* ağız */}
      <Path d="M36 30 L52 22 L54 26 L38 38 Z" fill={colors.sky} />
      <Rect
        x={50}
        y={18}
        width={8}
        height={10}
        rx={2}
        fill="#4E9CCB"
        transform="rotate(-25 54 23)"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  ground: { position: "absolute", backgroundColor: "#E9D2BB" },
});
