import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// ── Prayer config ────────────────────────────────────────────────
const PRAYERS = [
  { key: "Tahajud", label: "Tahajjud", emoji: "🌌", desc: "Late night" },
  { key: "Fajr",    label: "Fajr",    emoji: "🌅", desc: "Pre-dawn" },
  { key: "Sunrise", label: "Sunrise", emoji: "☀️",  desc: "Sunrise" },
  { key: "Dhuhr",   label: "Dhuhr",   emoji: "🌞", desc: "Midday" },
  { key: "Asr",     label: "Asr",     emoji: "🌤️",  desc: "Afternoon" },
  { key: "Maghrib", label: "Maghrib", emoji: "🌇", desc: "Sunset" },
  { key: "Isha",    label: "Isha",    emoji: "🌙", desc: "Night" },
];

// ── Helpers ──────────────────────────────────────────────────────
function to12Hour(time24: string): string {
  if (!time24) return "—";
  const [hourStr, min] = time24.split(":");
  const hour = parseInt(hourStr, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const h = hour % 12 || 12;
  return `${h}:${min} ${ampm}`;
}

function getHijriDate(data: any): string {
  try {
    const { day, month, year } = data.date.hijri;
    return `${day} ${month.en} ${year} AH`;
  } catch {
    return "";
  }
}

function getGregorianDate(data: any): string {
  try {
    return data.date.readable;
  } catch {
    return "";
  }
}

function getNextPrayer(timings: Record<string, string> | null): string {
  if (!timings) return "";
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  for (const { key, label } of PRAYERS) {
    if (key === "Sunrise") continue; // skip sunrise
    const [h, m] = (timings[key] ?? "").split(":").map(Number);
    if (!isNaN(h) && h * 60 + m > currentMins) return label;
  }
  return "Fajr"; // next day
}

function getCountdown(timings: Record<string, string> | null, nextPrayer: string): string {
  if (!timings || !nextPrayer) return "";
  const timeStr = timings[nextPrayer];
  if (!timeStr) return "";
  const [h, m] = timeStr.split(":").map(Number);
  const now = new Date();
  let diff = (h * 60 + m) - (now.getHours() * 60 + now.getMinutes());
  if (diff < 0) diff += 24 * 60;
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

// ── Component ────────────────────────────────────────────────────
export default function PrayerTracker() {
  const [timings, setTimings] = useState<Record<string, string> | null>(null);
  const [dateInfo, setDateInfo] = useState<{ hijri: string; gregorian: string }>({ hijri: "", gregorian: "" });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [prayed, setPrayed] = useState<Record<string, boolean>>({});
  const [now, setNow] = useState(new Date());

  // Tick every minute to update next prayer + countdown
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const fetchTimes = async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const res = await fetch(
        "https://api.aladhan.com/v1/timingsByCity?city=Mysore&country=India&method=1"
      );
      const data = await res.json();
      setTimings(data.data.timings);
      setDateInfo({
        hijri: getHijriDate(data.data),
        gregorian: getGregorianDate(data.data),
      });
    } catch {
      setError("Could not load prayer times. Check your connection.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchTimes(); }, []);

  const nextPrayer = getNextPrayer(timings);
  const countdown = getCountdown(timings, nextPrayer);

  const togglePrayed = (key: string) => {
    setPrayed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const prayedCount = Object.values(prayed).filter(Boolean).length;

  // ── Loading ────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={C.accent} />
        <Text style={styles.loadingText}>Loading prayer times…</Text>
      </View>
    );
  }

  // ── Error ──────────────────────────────────────────────────────
  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={{ fontSize: 40 }}>🕌</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => fetchTimes()}>
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchTimes(true)}
            tintColor={C.accent}
          />
        }
      >
        {/* Header */}
        <Text style={styles.title}>Prayer Times 🕌</Text>
        <Text style={styles.location}>📍 Mysore, India</Text>

        {/* Date card */}
        <View style={styles.dateCard}>
          <Text style={styles.gregorian}>{dateInfo.gregorian}</Text>
          <Text style={styles.hijri}>🌙 {dateInfo.hijri}</Text>
        </View>

        {/* Next prayer banner */}
        {nextPrayer ? (
          <View style={styles.nextBanner}>
            <View>
              <Text style={styles.nextLabel}>Next Prayer</Text>
              <Text style={styles.nextName}>
                {PRAYERS.find((p) => p.key === nextPrayer)?.emoji} {nextPrayer}
              </Text>
              <Text style={styles.nextTime}>
                {to12Hour(timings?.[nextPrayer] ?? "")}
              </Text>
            </View>
            <View style={styles.countdownBox}>
              <Text style={styles.countdownLabel}>in</Text>
              <Text style={styles.countdown}>{countdown}</Text>
            </View>
          </View>
        ) : null}

        {/* Progress */}
        <View style={styles.progressRow}>
          <Text style={styles.progressLabel}>
            Today's prayers: {prayedCount} of 5
          </Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${(prayedCount / 5) * 100}%` }]} />
          </View>
        </View>

        {/* Prayer cards */}
        {PRAYERS.map(({ key, label, emoji, desc }) => {
          const isNext = key === nextPrayer;
          const isSunrise = key === "Sunrise";
          const done = prayed[key];

          return (
            <TouchableOpacity
              key={key}
              style={[
                styles.card,
                isNext && styles.cardNext,
                done && styles.cardDone,
              ]}
              onPress={() => !isSunrise && togglePrayed(key)}
              activeOpacity={isSunrise ? 1 : 0.75}
            >
              <View style={styles.cardLeft}>
                <Text style={styles.cardEmoji}>{emoji}</Text>
                <View>
                  <Text style={[styles.cardName, isNext && styles.cardNameNext]}>
                    {label}
                  </Text>
                  <Text style={styles.cardDesc}>{desc}</Text>
                </View>
              </View>

              <View style={styles.cardRight}>
                <Text style={[styles.cardTime, isNext && styles.cardTimeNext]}>
                  {to12Hour(timings?.[key] ?? "")}
                </Text>
                {!isSunrise && (
                  <View style={[styles.checkCircle, done && styles.checkCircleDone]}>
                    {done && <Text style={styles.checkMark}>✓</Text>}
                  </View>
                )}
              </View>

              {isNext && (
                <View style={styles.nextTag}>
                  <Text style={styles.nextTagText}>NEXT</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        <Text style={styles.pullHint}>↓ Pull to refresh times</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Theme ────────────────────────────────────────────────────────
const C = {
  bg: "#FFF5F9",
  card: "#FFFFFF",
  border: "#F2D7EE",
  accent: "#B56EB5",
  accentLight: "#F9E5F5",
  accentDark: "#7A3F6E",
  sub: "#C08FAF",
  value: "#4A2040",
  next: "#F3E0FF",
  nextBorder: "#C87DD4",
  done: "#F0FFF4",
  doneBorder: "#A5D6A7",
  green: "#2E7D32",
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 48 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg, gap: 12, padding: 24 },

  // Header
  title: { fontSize: 26, fontWeight: "700", color: C.accentDark, marginBottom: 2 },
  location: { fontSize: 13, color: C.sub, marginBottom: 16 },

  // Date card
  dateCard: {
    backgroundColor: C.accentLight,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  gregorian: { fontSize: 14, fontWeight: "600", color: C.value },
  hijri: { fontSize: 13, color: C.accent, fontWeight: "500" },

  // Next prayer banner
  nextBanner: {
    backgroundColor: C.accent,
    borderRadius: 18,
    padding: 20,
    marginBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: C.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  nextLabel: { fontSize: 12, color: "rgba(255,255,255,0.75)", letterSpacing: 1, textTransform: "uppercase" },
  nextName: { fontSize: 22, fontWeight: "700", color: "#FFF", marginVertical: 2 },
  nextTime: { fontSize: 15, color: "rgba(255,255,255,0.9)", fontWeight: "500" },
  countdownBox: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 14, padding: 12, minWidth: 72 },
  countdownLabel: { fontSize: 11, color: "rgba(255,255,255,0.75)", textTransform: "uppercase" },
  countdown: { fontSize: 22, fontWeight: "800", color: "#FFF" },

  // Progress
  progressRow: { marginBottom: 16 },
  progressLabel: { fontSize: 12, color: C.sub, marginBottom: 6 },
  progressBar: { height: 6, backgroundColor: C.border, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: 6, backgroundColor: C.accent, borderRadius: 3 },

  // Prayer cards
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: C.border,
    shadowColor: "#E0AACC",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardNext: { borderColor: C.nextBorder, backgroundColor: C.next },
  cardDone: { borderColor: C.doneBorder, backgroundColor: C.done, opacity: 0.85 },
  cardLeft: { flexDirection: "row", alignItems: "center", gap: 14 },
  cardEmoji: { fontSize: 26 },
  cardName: { fontSize: 16, fontWeight: "600", color: C.value },
  cardNameNext: { color: C.accentDark, fontWeight: "700" },
  cardDesc: { fontSize: 11, color: C.sub, marginTop: 1 },
  cardRight: { alignItems: "flex-end", gap: 6 },
  cardTime: { fontSize: 16, fontWeight: "700", color: C.accent },
  cardTimeNext: { color: C.accentDark },
  checkCircle: {
    width: 24, height: 24, borderRadius: 12,
    borderWidth: 2, borderColor: C.border,
    alignItems: "center", justifyContent: "center",
  },
  checkCircleDone: { backgroundColor: C.green, borderColor: C.green },
  checkMark: { color: "#FFF", fontSize: 13, fontWeight: "700" },
  nextTag: {
    position: "absolute", top: 8, right: 48,
    backgroundColor: C.accent, borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  nextTagText: { fontSize: 9, color: "#FFF", fontWeight: "800", letterSpacing: 0.5 },

  // Misc
  pullHint: { textAlign: "center", fontSize: 11, color: C.border, marginTop: 8 },
  loadingText: { fontSize: 14, color: C.sub, marginTop: 8 },
  errorText: { fontSize: 15, color: "#C0556A", textAlign: "center", lineHeight: 22 },
  retryBtn: { marginTop: 8, backgroundColor: C.accent, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 12 },
  retryText: { color: "#FFF", fontWeight: "600", fontSize: 14 },
});