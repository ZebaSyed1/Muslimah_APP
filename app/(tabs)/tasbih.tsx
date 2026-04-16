import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    Vibration,
    View,
} from "react-native";

// ── Dhikr presets ─────────────────────────────────────────────────
const DHIKR_PRESETS = [
  { key: "subhanallah",   label: "Subḥānallāh",  arabic: "سُبْحَانَ اللَّهِ",   meaning: "Glory be to Allah",         target: 33, emoji: "🌸" },
  { key: "alhamdulillah", label: "Alḥamdulillāh", arabic: "الْحَمْدُ لِلَّهِ",   meaning: "All praise be to Allah",    target: 33, emoji: "🌿" },
  { key: "allahuakbar",   label: "Allāhu Akbar",  arabic: "اللَّهُ أَكْبَرُ",    meaning: "Allah is the Greatest",     target: 33, emoji: "✨" },
  { key: "lailahaillallah", label: "Lā ilāha illallāh", arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ", meaning: "There is no god but Allah", target: 100, emoji: "💜" },
  { key: "astaghfirullah", label: "Astaghfirullāh", arabic: "أَسْتَغْفِرُ اللَّهَ", meaning: "I seek Allah's forgiveness", target: 100, emoji: "🤲" },
  { key: "salawat",       label: "Ṣalawāt",       arabic: "صَلَّى اللَّهُ عَلَيْهِ", meaning: "Blessings on the Prophet ﷺ", target: 100, emoji: "🌙" },
  { key: "custom",        label: "Custom",         arabic: "ذِكر",               meaning: "Your own dhikr",            target: 99,  emoji: "📿" },
];

const STORAGE_KEY = "muslimah_tasbih";

interface TasbihData {
  counts: Record<string, number>;   // lifetime counts per dhikr
  sessions: number;                  // total sessions completed
}

// ── Component ─────────────────────────────────────────────────────
export default function TasbihScreen() {
  const [selectedKey, setSelectedKey] = useState("subhanallah");
  const [count, setCount] = useState(0);
  const [data, setData] = useState<TasbihData>({ counts: {}, sessions: 0 });
  const [loaded, setLoaded] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const ringAnim = useRef(new Animated.Value(0)).current;

  const selected = DHIKR_PRESETS.find((d) => d.key === selectedKey)!;
  const progress = Math.min(count / selected.target, 1);
  const isComplete = count >= selected.target;

  // ── Load from storage ─────────────────────────────────────────
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) setData(JSON.parse(raw));
      setLoaded(true);
    });
  }, []);

  const save = (updated: TasbihData) => {
    setData(updated);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  // ── Animate button press ──────────────────────────────────────
  const animateTap = () => {
    scaleAnim.setValue(0.88);
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 4,
      tension: 200,
    }).start();
  };

  // ── Glow on completion ────────────────────────────────────────
  const animateComplete = () => {
    glowAnim.setValue(0);
    Animated.sequence([
      Animated.timing(glowAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.timing(glowAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();

    ringAnim.setValue(0);
    Animated.timing(ringAnim, { toValue: 1, duration: 600, useNativeDriver: false }).start();
  };

  // ── Tap handler ───────────────────────────────────────────────
  const handleTap = () => {
    animateTap();
    Vibration.vibrate(18);

    const newCount = count + 1;
    setCount(newCount);

    // Update lifetime count
    const updatedCounts = {
      ...data.counts,
      [selectedKey]: (data.counts[selectedKey] ?? 0) + 1,
    };

    if (newCount === selected.target) {
      setJustCompleted(true);
      animateComplete();
      Vibration.vibrate([0, 60, 60, 60]);
      save({ counts: updatedCounts, sessions: data.sessions + 1 });
    } else {
      setJustCompleted(false);
      save({ counts: updatedCounts, sessions: data.sessions });
    }
  };

  // ── Reset current count ───────────────────────────────────────
  const handleReset = () => {
    setCount(0);
    setJustCompleted(false);
    ringAnim.setValue(0);
  };

  // ── Reset all data ────────────────────────────────────────────
  const handleResetAll = () => {
    Alert.alert("Reset All?", "This will clear all lifetime dhikr counts.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () => {
          setCount(0);
          setJustCompleted(false);
          save({ counts: {}, sessions: 0 });
        },
      },
    ]);
  };

  // ── Change dhikr ──────────────────────────────────────────────
  const selectDhikr = (key: string) => {
    setSelectedKey(key);
    setCount(0);
    setJustCompleted(false);
    ringAnim.setValue(0);
  };

  const glowOpacity = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] });
  const ringColor = ringAnim.interpolate({ inputRange: [0, 1], outputRange: [C.border, C.accent] });

  if (!loaded) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Text style={styles.title}>Tasbih 📿</Text>
        <Text style={styles.subtitle}>Digital dhikr counter</Text>

        {/* Dhikr selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.selectorRow}
        >
          {DHIKR_PRESETS.map((d) => (
            <TouchableOpacity
              key={d.key}
              style={[styles.chip, selectedKey === d.key && styles.chipActive]}
              onPress={() => selectDhikr(d.key)}
            >
              <Text style={styles.chipEmoji}>{d.emoji}</Text>
              <Text style={[styles.chipText, selectedKey === d.key && styles.chipTextActive]}>
                {d.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Arabic display */}
        <View style={styles.arabicCard}>
          <Text style={styles.arabicText}>{selected.arabic}</Text>
          <Text style={styles.arabicLabel}>{selected.label}</Text>
          <Text style={styles.arabicMeaning}>{selected.meaning}</Text>
        </View>

        {/* Progress arc (simple bar) */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBg}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: `${progress * 100}%`,
                  backgroundColor: isComplete ? "#A5D6A7" : C.accent,
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {count} / {selected.target}
          </Text>
        </View>

        {/* Completion banner */}
        {justCompleted && (
          <Animated.View style={[styles.completeBanner, { opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1] }) }]}>
            <Text style={styles.completeBannerText}>
              ✨ Māshāʾallāh! {selected.target} {selected.label} complete!
            </Text>
          </Animated.View>
        )}

        {/* Main tap button */}
        <View style={styles.buttonArea}>
          {/* Glow layer */}
          <Animated.View style={[styles.glow, { opacity: glowOpacity }]} />

          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
              style={[styles.tapButton, isComplete && styles.tapButtonComplete]}
              onPress={handleTap}
              activeOpacity={0.85}
            >
              <Text style={styles.tapCount}>{count}</Text>
              <Text style={styles.tapLabel}>
                {isComplete ? "✅ Complete!" : "Tap to count"}
              </Text>
              <Text style={styles.tapEmoji}>{selected.emoji}</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          <TouchableOpacity style={styles.controlBtn} onPress={handleReset}>
            <Text style={styles.controlBtnText}>🔄 Reset</Text>
          </TouchableOpacity>
          <View style={styles.targetBadge}>
            <Text style={styles.targetText}>Target: {selected.target}</Text>
          </View>
          <TouchableOpacity style={styles.controlBtn} onPress={handleResetAll}>
            <Text style={[styles.controlBtnText, { color: "#C0556A" }]}>🗑 Clear All</Text>
          </TouchableOpacity>
        </View>

        {/* Stats ────────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Lifetime Counts</Text>
        <View style={styles.statsGrid}>
          {DHIKR_PRESETS.filter((d) => (data.counts[d.key] ?? 0) > 0).map((d) => (
            <View key={d.key} style={styles.statCard}>
              <Text style={styles.statEmoji}>{d.emoji}</Text>
              <Text style={styles.statDhikr}>{d.label}</Text>
              <Text style={styles.statCount}>
                {(data.counts[d.key] ?? 0).toLocaleString()}
              </Text>
            </View>
          ))}
          {Object.keys(data.counts).length === 0 && (
            <Text style={styles.emptyText}>Start counting to see your stats 🌸</Text>
          )}
        </View>

        {/* Sessions */}
        {data.sessions > 0 && (
          <View style={styles.sessionsBadge}>
            <Text style={styles.sessionsText}>
              📿 {data.sessions} complete session{data.sessions !== 1 ? "s" : ""}
            </Text>
          </View>
        )}

        {/* Sunnah reminder */}
        <View style={styles.sunnahCard}>
          <Text style={styles.sunnahTitle}>☀️ Sunnah After Prayer</Text>
          <Text style={styles.sunnahText}>
            The Prophet ﷺ said: "Whoever says Subḥānallāh 33 times, Alḥamdulillāh 33 times, and Allāhu Akbar 33 times after each prayer — that is 99 — then completes it with Lā ilāha illallāh... his sins will be forgiven." (Muslim)
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// ── Theme ─────────────────────────────────────────────────────────
const C = {
  bg: "#FFF5F9", card: "#FFFFFF", border: "#F2D7EE",
  accent: "#B56EB5", accentLight: "#F9E5F5",
  text: "#7A3F6E", sub: "#C08FAF", value: "#4A2040",
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 48, alignItems: "center" },

  title: { fontSize: 26, fontWeight: "700", color: C.text, alignSelf: "flex-start" },
  subtitle: { fontSize: 13, color: C.sub, alignSelf: "flex-start", marginBottom: 20 },

  // Selector
  selectorRow: { paddingBottom: 4, gap: 8, paddingRight: 20 },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: C.card, borderRadius: 20, borderWidth: 1.5,
    borderColor: C.border, paddingVertical: 7, paddingHorizontal: 14,
  },
  chipActive: { backgroundColor: C.accentLight, borderColor: C.accent },
  chipEmoji: { fontSize: 14 },
  chipText: { fontSize: 12, color: C.sub, fontWeight: "500" },
  chipTextActive: { color: C.text, fontWeight: "700" },

  // Arabic card
  arabicCard: {
    width: "100%", backgroundColor: C.card, borderRadius: 18,
    borderWidth: 1.5, borderColor: C.border, padding: 20,
    alignItems: "center", marginTop: 16, marginBottom: 16,
    shadowColor: "#E0AACC", shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15, shadowRadius: 8, elevation: 3,
  },
  arabicText: { fontSize: 32, color: C.text, fontWeight: "700", textAlign: "center", marginBottom: 6, lineHeight: 48 },
  arabicLabel: { fontSize: 15, color: C.accent, fontWeight: "600", marginBottom: 2 },
  arabicMeaning: { fontSize: 12, color: C.sub },

  // Progress
  progressContainer: { width: "100%", marginBottom: 12 },
  progressBg: { height: 8, backgroundColor: C.border, borderRadius: 4, overflow: "hidden", marginBottom: 6 },
  progressFill: { height: 8, borderRadius: 4 },
  progressText: { fontSize: 12, color: C.sub, textAlign: "right" },

  // Completion banner
  completeBanner: {
    width: "100%", backgroundColor: "#E8F5E9", borderRadius: 12,
    borderWidth: 1, borderColor: "#A5D6A7",
    padding: 12, alignItems: "center", marginBottom: 8,
  },
  completeBannerText: { fontSize: 14, color: "#2E7D32", fontWeight: "600", textAlign: "center" },

  // Tap button
  buttonArea: { alignItems: "center", justifyContent: "center", marginVertical: 8, position: "relative" },
  glow: {
    position: "absolute", width: 240, height: 240,
    borderRadius: 120, backgroundColor: C.accent,
  },
  tapButton: {
    width: 210, height: 210, borderRadius: 105,
    backgroundColor: C.accent, alignItems: "center",
    justifyContent: "center", gap: 4,
    shadowColor: C.accent, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 20, elevation: 10,
  },
  tapButtonComplete: { backgroundColor: "#81C784" },
  tapCount: { fontSize: 58, fontWeight: "800", color: "#FFF", lineHeight: 66 },
  tapLabel: { fontSize: 13, color: "rgba(255,255,255,0.85)", fontWeight: "500" },
  tapEmoji: { fontSize: 22, marginTop: 2 },

  // Controls
  controls: {
    flexDirection: "row", alignItems: "center",
    gap: 12, marginTop: 20, marginBottom: 8, width: "100%",
    justifyContent: "space-between",
  },
  controlBtn: {
    backgroundColor: C.card, borderRadius: 12, borderWidth: 1,
    borderColor: C.border, paddingVertical: 10, paddingHorizontal: 16,
  },
  controlBtnText: { fontSize: 13, color: C.text, fontWeight: "600" },
  targetBadge: {
    backgroundColor: C.accentLight, borderRadius: 10,
    borderWidth: 1, borderColor: C.border,
    paddingVertical: 8, paddingHorizontal: 14,
  },
  targetText: { fontSize: 13, color: C.text, fontWeight: "600" },

  // Stats
  sectionTitle: { fontSize: 15, fontWeight: "700", color: C.text, alignSelf: "flex-start", marginTop: 16, marginBottom: 10 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, width: "100%", marginBottom: 12 },
  statCard: {
    backgroundColor: C.card, borderRadius: 14, borderWidth: 1,
    borderColor: C.border, padding: 12, alignItems: "center",
    minWidth: "30%", flex: 1,
  },
  statEmoji: { fontSize: 20, marginBottom: 4 },
  statDhikr: { fontSize: 10, color: C.sub, textAlign: "center", marginBottom: 2 },
  statCount: { fontSize: 16, fontWeight: "800", color: C.value },
  emptyText: { fontSize: 13, color: C.sub, fontStyle: "italic" },

  // Sessions
  sessionsBadge: {
    backgroundColor: C.accentLight, borderRadius: 12, borderWidth: 1,
    borderColor: C.border, paddingVertical: 10, paddingHorizontal: 20,
    marginBottom: 16,
  },
  sessionsText: { fontSize: 14, color: C.text, fontWeight: "600" },

  // Sunnah card
  sunnahCard: {
    width: "100%", backgroundColor: "#FFF8E7", borderRadius: 16,
    borderWidth: 1, borderColor: "#FFE0B2", padding: 16, marginTop: 8,
  },
  sunnahTitle: { fontSize: 14, fontWeight: "700", color: "#E65100", marginBottom: 8 },
  sunnahText: { fontSize: 12, color: "#5D4037", lineHeight: 18 },
});