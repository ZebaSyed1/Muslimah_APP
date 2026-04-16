import * as Location from "expo-location";
import { Magnetometer } from "expo-sensors";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const MECCA = { lat: 21.4225, lng: 39.8262 };

function getQiblaBearing(userLat: number, userLng: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const dLng = toRad(MECCA.lng - userLng);
  const x = Math.sin(dLng) * Math.cos(toRad(MECCA.lat));
  const y =
    Math.cos(toRad(userLat)) * Math.sin(toRad(MECCA.lat)) -
    Math.sin(toRad(userLat)) * Math.cos(toRad(MECCA.lat)) * Math.cos(dLng);
  return (toDeg(Math.atan2(x, y)) + 360) % 360;
}

function getMagHeading({ x, y }: { x: number; y: number }): number {
  return (Math.atan2(y, x) * (180 / Math.PI) + 360) % 360;
}

const CARDINALS = [
  { label: "N", deg: 0 }, { label: "NE", deg: 45 },
  { label: "E", deg: 90 }, { label: "SE", deg: 135 },
  { label: "S", deg: 180 }, { label: "SW", deg: 225 },
  { label: "W", deg: 270 }, { label: "NW", deg: 315 },
];

const RING = 270;

// ── Web fallback ─────────────────────────────────────────────────
function QiblaWebFallback() {
  return (
    <View style={styles.centered}>
      <Text style={{ fontSize: 52 }}>🧭</Text>
      <Text style={styles.title}>Qibla Compass</Text>
      <Text style={[styles.subtitle, { textAlign: "center", paddingHorizontal: 32, marginTop: 8 }]}>
        This feature requires a physical device with a magnetometer.
      </Text>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>📱 Open in Expo Go on your phone</Text>
      </View>
      <Text style={styles.tip}>
        💡 Run{" "}
        <Text style={{ fontWeight: "700", color: C.accent }}>npx expo start</Text>
        {" "}and scan the QR code with Expo Go
      </Text>
    </View>
  );
}

// ── Main compass (native only) ───────────────────────────────────
function QiblaCompass() {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [qibla, setQibla] = useState<number | null>(null);
  const [heading, setHeading] = useState(0);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [errorMsg, setErrorMsg] = useState("");

  const rotation = useRef(new Animated.Value(0)).current;
  const prevAngle = useRef(0);

  useEffect(() => {
    (async () => {
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== "granted") {
        setErrorMsg("Location permission is needed to calculate Qibla.");
        setStatus("error");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const { latitude, longitude } = loc.coords;
      setCoords({ lat: latitude, lng: longitude });
      setQibla(getQiblaBearing(latitude, longitude));
      setStatus("ready");
    })();
  }, []);

  useEffect(() => {
    Magnetometer.setUpdateInterval(100);
    const sub = Magnetometer.addListener((data) => setHeading(getMagHeading(data)));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (qibla === null) return;
    let target = qibla - heading;
    let delta = target - prevAngle.current;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const smooth = prevAngle.current + delta;
    prevAngle.current = smooth;
    Animated.timing(rotation, {
      toValue: smooth,
      duration: 180,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [heading, qibla]);

  const spin = rotation.interpolate({
    inputRange: [-720, 720],
    outputRange: ["-720deg", "720deg"],
  });

  const diff = qibla !== null ? Math.abs(((qibla - heading + 540) % 360) - 180) : null;
  const isAligned = diff !== null && diff < 5;

  if (status === "loading") {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={C.accent} />
        <Text style={styles.loadingText}>Finding your location…</Text>
      </View>
    );
  }

  if (status === "error") {
    return (
      <View style={styles.centered}>
        <Text style={{ fontSize: 40 }}>📍</Text>
        <Text style={styles.errorText}>{errorMsg}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>Qibla Direction</Text>
        <Text style={styles.subtitle}>Point the arrow toward the Kaaba 🕋</Text>

        <View style={styles.ringOuter}>
          <View style={styles.ring}>
            {CARDINALS.map(({ label, deg }) => {
              const rad = (deg * Math.PI) / 180;
              const r = RING / 2 - 22;
              return (
                <Text
                  key={label}
                  style={[
                    styles.cardinal,
                    label === "N" ? styles.cardinalN : null,
                    { transform: [{ translateX: r * Math.sin(rad) - 8 }, { translateY: -r * Math.cos(rad) - 8 }] },
                  ]}
                >
                  {label}
                </Text>
              );
            })}

            <Animated.View style={[styles.needle, { transform: [{ rotate: spin }] }]}>
              <View style={styles.needleTop} />
              <View style={styles.needleCenter} />
              <View style={styles.needleBottom} />
            </Animated.View>

            <View style={styles.jewel} />
          </View>
        </View>

        <View style={[styles.badge, isAligned && styles.badgeAligned]}>
          <Text style={[styles.badgeText, isAligned && styles.badgeTextAligned]}>
            {isAligned ? "✅ Facing Qibla" : "🔄 Rotate to align"}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.pill}>
            <Text style={styles.pillLabel}>Qibla</Text>
            <Text style={styles.pillValue}>{Math.round(qibla!)}°</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillLabel}>Heading</Text>
            <Text style={styles.pillValue}>{Math.round(heading)}°</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillLabel}>Diff</Text>
            <Text style={styles.pillValue}>{Math.round(diff!)}°</Text>
          </View>
        </View>

        {coords && (
          <Text style={styles.locationText}>
            📍 {coords.lat.toFixed(4)}°, {coords.lng.toFixed(4)}°
          </Text>
        )}
        <Text style={styles.tip}>
          💡 Move your phone in a figure-8 to improve accuracy
        </Text>
      </View>
    </SafeAreaView>
  );
}

// ── Single export — auto-selects based on platform ───────────────
export default function QiblaScreen() {
  if (Platform.OS === "web") return <QiblaWebFallback />;
  return <QiblaCompass />;
}

// ── Theme & styles ───────────────────────────────────────────────
const C = {
  bg: "#FFF5F9", ring: "#FAE8F5", ringBorder: "#E0AACC",
  accent: "#B56EB5", accentLight: "#F9E5F5",
  text: "#7A3F6E", sub: "#C08FAF", value: "#4A2040",
  needleTop: "#B56EB5", needleBottom: "#F0B8D8", white: "#FFFFFF",
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, paddingBottom: 20, backgroundColor: C.bg },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg, gap: 12, padding: 24 },
  title: { fontSize: 26, fontWeight: "700", color: C.text, letterSpacing: 0.3, marginBottom: 4 },
  subtitle: { fontSize: 13, color: C.sub, marginBottom: 36 },
  ringOuter: { shadowColor: C.ringBorder, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 8, borderRadius: RING / 2 },
  ring: { width: RING, height: RING, borderRadius: RING / 2, backgroundColor: C.ring, borderWidth: 3, borderColor: C.ringBorder, alignItems: "center", justifyContent: "center" },
  cardinal: { position: "absolute", fontSize: 11, fontWeight: "600", color: C.sub, width: 24, textAlign: "center" },
  cardinalN: { color: C.accent, fontWeight: "800", fontSize: 13 },
  needle: { position: "absolute", alignItems: "center", height: RING * 0.72, justifyContent: "center" },
  needleTop: { width: 12, height: RING * 0.3, borderRadius: 6, backgroundColor: C.needleTop },
  needleCenter: { width: 16, height: 16, borderRadius: 8, backgroundColor: C.white, borderWidth: 2, borderColor: C.accent, marginVertical: 2 },
  needleBottom: { width: 12, height: RING * 0.3, borderRadius: 6, backgroundColor: C.needleBottom },
  jewel: { position: "absolute", width: 12, height: 12, borderRadius: 6, backgroundColor: C.accent },
  badge: { marginTop: 28, paddingVertical: 8, paddingHorizontal: 20, borderRadius: 20, backgroundColor: C.accentLight, borderWidth: 1, borderColor: C.ringBorder },
  badgeAligned: { backgroundColor: "#E8F5E9", borderColor: "#A5D6A7" },
  badgeText: { fontSize: 14, color: C.text, fontWeight: "600" },
  badgeTextAligned: { color: "#2E7D32" },
  infoRow: { flexDirection: "row", gap: 12, marginTop: 20 },
  pill: { backgroundColor: C.accentLight, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 18, alignItems: "center", borderWidth: 1, borderColor: C.ringBorder, minWidth: 80 },
  pillLabel: { fontSize: 10, color: C.sub, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 },
  pillValue: { fontSize: 18, fontWeight: "700", color: C.text },
  locationText: { marginTop: 16, fontSize: 12, color: C.sub },
  tip: { marginTop: 14, fontSize: 11, color: C.sub, textAlign: "center", paddingHorizontal: 20, lineHeight: 16 },
  loadingText: { fontSize: 14, color: C.sub },
  errorText: { fontSize: 15, color: "#C0556A", textAlign: "center", paddingHorizontal: 30, lineHeight: 22 },
});