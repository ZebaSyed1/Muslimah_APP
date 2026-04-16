import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// ── Types ────────────────────────────────────────────────────────
type Phase = "hayd" | "tuhr" | "istihada";

interface CycleEntry {
  startDate: string;   // ISO string
  endDate?: string;    // ISO string, set when period ends
}

interface Symptom {
  key: string;
  label: string;
  emoji: string;
}

// ── Constants ────────────────────────────────────────────────────
const SYMPTOMS: Symptom[] = [
  { key: "cramps",    label: "Cramps",     emoji: "🌀" },
  { key: "headache",  label: "Headache",   emoji: "🤕" },
  { key: "fatigue",   label: "Fatigue",    emoji: "😴" },
  { key: "bloating",  label: "Bloating",   emoji: "💧" },
  { key: "spotting",  label: "Spotting",   emoji: "🩸" },
  { key: "mood",      label: "Mood swings",emoji: "🌊" },
  { key: "backpain",  label: "Back pain",  emoji: "🔥" },
  { key: "nausea",    label: "Nausea",     emoji: "🤢" },
];

const CYCLE_LENGTH = 28; // default avg
const PERIOD_LENGTH = 5; // default avg
const STORAGE_KEY = "muslimah_cycles";

// ── Helpers ──────────────────────────────────────────────────────
function today(): string {
  return new Date().toISOString().split("T")[0];
}

function daysBetween(a: string, b: string): number {
  return Math.floor(
    (new Date(b).getTime() - new Date(a).getTime()) / (1000 * 60 * 60 * 24)
  );
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function getDayOfCycle(lastStart: string): number {
  return daysBetween(lastStart, today()) + 1;
}

function getPhase(cycles: CycleEntry[]): Phase {
  if (cycles.length === 0) return "tuhr";
  const latest = cycles[cycles.length - 1];
  if (!latest.endDate) return "hayd"; // period ongoing
  const daysSinceEnd = daysBetween(latest.endDate, today());
  if (daysSinceEnd === 0) return "hayd"; // ended today
  return "tuhr";
}

function predictNextPeriod(cycles: CycleEntry[]): string | null {
  if (cycles.length === 0) return null;
  const latest = cycles[cycles.length - 1];
  return addDays(latest.startDate, CYCLE_LENGTH);
}

function getDaysUntilNext(cycles: CycleEntry[]): number | null {
  const next = predictNextPeriod(cycles);
  if (!next) return null;
  return daysBetween(today(), next);
}
const C = {
  bg: "#FFF5F9", card: "#FFFFFF", border: "#F2D7EE",
  accent: "#B56EB5", accentLight: "#F9E5F5",
  text: "#7A3F6E", sub: "#C08FAF", value: "#4A2040",
};

const C_HAYD = { bg: "#FFF0F5", border: "#F2AACC", text: "#B5336E", tip: "rgba(255,255,255,0.6)" };
const C_TUHR = { bg: "#F0FFF5", border: "#A5D6B0", text: "#2E7D52", tip: "rgba(255,255,255,0.6)" };
const C_ISTH = { bg: "#F5F0FF", border: "#C9AAEE", text: "#6E3FA5", tip: "rgba(255,255,255,0.6)" };

// ── Phase config ─────────────────────────────────────────────────
const PHASE_CONFIG = {
  hayd: {
    label: "Hayd",
    arabicLabel: "حيض",
    desc: "Menstrual period — prayers & fasting are paused",
    emoji: "🌸",
    color: C_HAYD,
    tip: "Remember to make up your fasts after your period. No need to make up prayers. 🤍",
  },
  tuhr: {
    label: "Tuhr",
    arabicLabel: "طُهر",
    desc: "Period of purity — prayers & fasting are active",
    emoji: "🌿",
    color: C_TUHR,
    tip: "You are in a state of purity. Don't forget your 5 daily prayers! 🕌",
  },
  istihada: {
    label: "Istiḥāḍa",
    arabicLabel: "استحاضة",
    desc: "Irregular bleeding — prayers continue as normal",
    emoji: "💜",
    color: C_ISTH,
    tip: "Irregular bleeding does not prevent prayer. Perform wudu before each salah. 🤲",
  },
};

// ── Mini calendar (last 35 days) ─────────────────────────────────
function buildCalendarDots(cycles: CycleEntry[]) {
  const days: { date: string; type: "hayd" | "tuhr" | "today" }[] = [];
  for (let i = 34; i >= 0; i--) {
    const d = addDays(today(), -i);
    let type: "hayd" | "tuhr" | "today" = i === 0 ? "today" : "tuhr";
    for (const c of cycles) {
      const end = c.endDate ?? today();
      if (d >= c.startDate && d <= end) { type = "hayd"; break; }
    }
    days.push({ date: d, type });
  }
  return days;
}

// ── Component ────────────────────────────────────────────────────
export default function CycleTracker() {
  const [cycles, setCycles] = useState<CycleEntry[]>([]);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Load from storage
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) setCycles(JSON.parse(raw));
      setLoaded(true);
    });
  }, []);

  // Save to storage whenever cycles change
  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cycles));
  }, [cycles, loaded]);

  const phase = getPhase(cycles);
  const latest = cycles[cycles.length - 1];
  const isOnPeriod = phase === "hayd";
  const cycleDay = latest ? getDayOfCycle(latest.startDate) : null;
  const nextPeriod = predictNextPeriod(cycles);
  const daysUntilNext = getDaysUntilNext(cycles);
  const phaseInfo = PHASE_CONFIG[phase];
  const calDots = buildCalendarDots(cycles);

  const startPeriod = () => {
    if (isOnPeriod) return;
    setCycles((prev) => [...prev, { startDate: today() }]);
    setSymptoms([]);
  };

  const endPeriod = () => {
    if (!isOnPeriod) return;
    Alert.alert(
      "End Period?",
      "Mark today as the end of your period?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, End Period",
          style: "default",
          onPress: () => {
            setCycles((prev) => {
              const updated = [...prev];
              updated[updated.length - 1] = {
                ...updated[updated.length - 1],
                endDate: today(),
              };
              return updated;
            });
          },
        },
      ]
    );
  };

  const resetAll = () => {
    Alert.alert(
      "Reset All Data?",
      "This will delete all your cycle history.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: () => { setCycles([]); setSymptoms([]); },
        },
      ]
    );
  };

  const toggleSymptom = (key: string) => {
    setSymptoms((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
    );
  };

  if (!loaded) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Text style={styles.title}>Cycle Tracker 🌸</Text>
        <Text style={styles.subtitle}>Track your cycle with Islamic guidance</Text>

        {/* Phase banner */}
        <View style={[styles.phaseBanner, { backgroundColor: phaseInfo.color.bg, borderColor: phaseInfo.color.border }]}>
          <View style={styles.phaseTop}>
            <Text style={styles.phaseEmoji}>{phaseInfo.emoji}</Text>
            <View style={{ flex: 1 }}>
              <View style={styles.phaseLabels}>
                <Text style={[styles.phaseLabel, { color: phaseInfo.color.text }]}>{phaseInfo.label}</Text>
                <Text style={[styles.phaseArabic, { color: phaseInfo.color.text }]}>{phaseInfo.arabicLabel}</Text>
              </View>
              <Text style={styles.phaseDesc}>{phaseInfo.desc}</Text>
            </View>
            {isOnPeriod && cycleDay !== null && (
              <View style={[styles.dayBadge, { backgroundColor: phaseInfo.color.text }]}>
                <Text style={styles.dayBadgeNum}>{cycleDay}</Text>
                <Text style={styles.dayBadgeLabel}>day</Text>
              </View>
            )}
          </View>
          <View style={[styles.tipBox, { backgroundColor: phaseInfo.color.tip }]}>
            <Text style={styles.tipText}>{phaseInfo.tip}</Text>
          </View>
        </View>

        {/* Action buttons */}
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.btn, styles.btnStart, isOnPeriod && styles.btnDisabled]}
            onPress={startPeriod}
            disabled={isOnPeriod}
          >
            <Text style={styles.btnText}>🩸 Start Period</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, styles.btnEnd, !isOnPeriod && styles.btnDisabled]}
            onPress={endPeriod}
            disabled={!isOnPeriod}
          >
            <Text style={styles.btnText}>✅ End Period</Text>
          </TouchableOpacity>
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={styles.statEmoji}>📅</Text>
            <Text style={styles.statLabel}>Cycle Day</Text>
            <Text style={styles.statValue}>{isOnPeriod && cycleDay ? `Day ${cycleDay}` : "—"}</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statEmoji}>🔮</Text>
            <Text style={styles.statLabel}>Next Period</Text>
            <Text style={styles.statValue}>
              {daysUntilNext !== null
                ? daysUntilNext === 0 ? "Today" : `in ${daysUntilNext}d`
                : "—"}
            </Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statEmoji}>📊</Text>
            <Text style={styles.statLabel}>Cycles</Text>
            <Text style={styles.statValue}>{cycles.length}</Text>
          </View>
        </View>

        {/* Next period date */}
        {nextPeriod && (
          <View style={styles.nextCard}>
            <Text style={styles.nextCardLabel}>🔮 Predicted Next Period</Text>
            <Text style={styles.nextCardDate}>{formatDate(nextPeriod)}</Text>
            <Text style={styles.nextCardNote}>Based on a {CYCLE_LENGTH}-day average cycle</Text>
          </View>
        )}

        {/* Mini calendar */}
        <Text style={styles.sectionTitle}>Last 35 Days</Text>
        <View style={styles.calGrid}>
          {calDots.map(({ date, type }) => (
            <View
              key={date}
              style={[
                styles.dot,
                type === "hayd" && styles.dotHayd,
                type === "today" && styles.dotToday,
              ]}
            />
          ))}
        </View>
        <View style={styles.legend}>
          <View style={styles.legendItem}><View style={[styles.dot, styles.dotHayd]} /><Text style={styles.legendText}>Period</Text></View>
          <View style={styles.legendItem}><View style={[styles.dot, styles.dotToday]} /><Text style={styles.legendText}>Today</Text></View>
          <View style={styles.legendItem}><View style={styles.dot} /><Text style={styles.legendText}>Tuhr</Text></View>
        </View>

        {/* Symptoms */}
        <Text style={styles.sectionTitle}>Today's Symptoms</Text>
        <View style={styles.symptomsGrid}>
          {SYMPTOMS.map(({ key, label, emoji }) => (
            <TouchableOpacity
              key={key}
              style={[styles.symptomChip, symptoms.includes(key) && styles.symptomChipActive]}
              onPress={() => toggleSymptom(key)}
            >
              <Text style={styles.symptomEmoji}>{emoji}</Text>
              <Text style={[styles.symptomLabel, symptoms.includes(key) && styles.symptomLabelActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* History */}
        {cycles.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Cycle History</Text>
            {[...cycles].reverse().slice(0, 5).map((c, i) => (
              <View key={i} style={styles.historyCard}>
                <Text style={styles.historyEmoji}>🩸</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.historyDate}>Started: {formatDate(c.startDate)}</Text>
                  {c.endDate && (
                    <Text style={styles.historyDuration}>
                      Duration: {daysBetween(c.startDate, c.endDate) + 1} days • Ended {formatDate(c.endDate)}
                    </Text>
                  )}
                  {!c.endDate && (
                    <Text style={[styles.historyDuration, { color: C.accent }]}>Ongoing…</Text>
                  )}
                </View>
              </View>
            ))}
          </>
        )}

        {/* Istihadha toggle */}
        <TouchableOpacity
          style={styles.istihadhaBtn}
          onPress={() =>
            Alert.alert(
              "Istiḥāḍa",
              "If you are experiencing irregular bleeding outside your normal cycle, this is istiḥāḍa. You should continue performing your daily prayers. Make wudu before each salah.\n\nConsult a scholar if you are unsure."
            )
          }
        >
          <Text style={styles.istihadhaBtnText}>💜 What is Istiḥāḍa?</Text>
        </TouchableOpacity>

        {/* Reset */}
        <TouchableOpacity style={styles.resetBtn} onPress={resetAll}>
          <Text style={styles.resetText}>🗑 Reset All Data</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

// ── Theme ────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 48 },

  title: { fontSize: 26, fontWeight: "700", color: C.text, marginBottom: 2 },
  subtitle: { fontSize: 13, color: C.sub, marginBottom: 20 },

  // Phase banner
  phaseBanner: {
    borderRadius: 18, borderWidth: 1.5,
    padding: 16, marginBottom: 20,
    shadowColor: "#E0AACC", shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 4,
  },
  phaseTop: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  phaseEmoji: { fontSize: 32 },
  phaseLabels: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  phaseLabel: { fontSize: 20, fontWeight: "700" },
  phaseArabic: { fontSize: 16, fontWeight: "500" },
  phaseDesc: { fontSize: 12, color: C.sub, marginTop: 2 },
  dayBadge: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, alignItems: "center" },
  dayBadgeNum: { fontSize: 22, fontWeight: "800", color: "#FFF" },
  dayBadgeLabel: { fontSize: 10, color: "rgba(255,255,255,0.8)", textTransform: "uppercase" },
  tipBox: { borderRadius: 10, padding: 10 },
  tipText: { fontSize: 12, color: C.value, lineHeight: 18 },

  // Buttons
  btnRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  btn: { flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: "center", shadowColor: "#E0AACC", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 3 },
  btnStart: { backgroundColor: "#F2AACC" },
  btnEnd: { backgroundColor: "#A5D6B0" },
  btnDisabled: { opacity: 0.35 },
  btnText: { fontSize: 15, fontWeight: "700", color: C.value },

  // Stats
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  statPill: { flex: 1, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.border, padding: 12, alignItems: "center", gap: 3 },
  statEmoji: { fontSize: 20 },
  statLabel: { fontSize: 10, color: C.sub, textTransform: "uppercase", letterSpacing: 0.5 },
  statValue: { fontSize: 14, fontWeight: "700", color: C.value },

  // Next period card
  nextCard: {
    backgroundColor: C.accentLight, borderRadius: 14, borderWidth: 1,
    borderColor: C.border, padding: 14, marginBottom: 20, alignItems: "center",
  },
  nextCardLabel: { fontSize: 12, color: C.sub, marginBottom: 4 },
  nextCardDate: { fontSize: 20, fontWeight: "700", color: C.text, marginBottom: 2 },
  nextCardNote: { fontSize: 11, color: C.sub },

  // Calendar
  sectionTitle: { fontSize: 15, fontWeight: "700", color: C.text, marginBottom: 10, marginTop: 4 },
  calGrid: { flexDirection: "row", flexWrap: "wrap", gap: 5, marginBottom: 8 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: C.border },
  dotHayd: { backgroundColor: "#F2AACC" },
  dotToday: { backgroundColor: C.accent, borderWidth: 2, borderColor: C.text },
  legend: { flexDirection: "row", gap: 16, marginBottom: 20 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendText: { fontSize: 11, color: C.sub },

  // Symptoms
  symptomsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  symptomChip: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: C.card, borderRadius: 20, borderWidth: 1,
    borderColor: C.border, paddingVertical: 7, paddingHorizontal: 12,
  },
  symptomChipActive: { backgroundColor: C.accentLight, borderColor: C.accent },
  symptomEmoji: { fontSize: 14 },
  symptomLabel: { fontSize: 12, color: C.sub },
  symptomLabelActive: { color: C.text, fontWeight: "600" },

  // History
  historyCard: {
    backgroundColor: C.card, borderRadius: 12, borderWidth: 1,
    borderColor: C.border, padding: 12, marginBottom: 8,
    flexDirection: "row", alignItems: "center", gap: 12,
  },
  historyEmoji: { fontSize: 20 },
  historyDate: { fontSize: 14, fontWeight: "600", color: C.value },
  historyDuration: { fontSize: 12, color: C.sub, marginTop: 2 },

  // Bottom buttons
  istihadhaBtn: {
    borderRadius: 12, borderWidth: 1, borderColor: "#C9AAEE",
    backgroundColor: "#F5F0FF", padding: 14,
    alignItems: "center", marginBottom: 10, marginTop: 8,
  },
  istihadhaBtnText: { fontSize: 14, color: "#6E3FA5", fontWeight: "600" },
  resetBtn: { alignItems: "center", paddingVertical: 12 },
  resetText: { fontSize: 13, color: "#C0556A" },
});