import { useRouter } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const CARDS = [
  { title: "Next Prayer", value: "Maghrib • 6:42 PM", emoji: "🕌", route: "/prayerTracker" },
  { title: "Cycle Status", value: "Day 3", emoji: "🌙", route: "/cycleTracker" },
  { title: "Quran", value: "Continue reading", emoji: "📖", route: "/quran" },
  { title: "Qibla", value: "Find direction", emoji: "🧭", route: "/qibla" },
  { title: "Tasbih", value: "Count dhikr", emoji: "📿", route: "/tasbih" },
  { title: "Prayer Tracker", value: "3 of 5 today", emoji: "✅", route: "/prayerTracker" },
  { title: "Dua", value: "Daily duas", emoji: "🤲", route: "/dua" },
  { title: "Hadith", value: "Read today's hadith", emoji: "📜", route: "/hadith" },
  { title: "Fasting", value: "Track your fast", emoji: "🌙", route: "/fasting" },
  { title: "Zakat", value: "Calculate zakat", emoji: "💛", route: "/zakat" },
  { title: "Islamic Calendar", value: "View Hijri dates", emoji: "📅", route: "/calendar" },
  { title: "Community", value: "Join sisters", emoji: "🌸", route: "/community" },
];

export default function Index() {
  const router = useRouter();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>Assalamu Alaikum 🌸</Text>
        <Text style={styles.subGreeting}>May your day be blessed</Text>
      </View>

      {/* Cards Grid */}
      <View style={styles.grid}>
        {CARDS.map((card) => (
          <TouchableOpacity
            key={card.title}
            style={styles.card}
            onPress={() => router.push(card.route as any)}
            activeOpacity={0.8}
          >
            <Text style={styles.cardEmoji}>{card.emoji}</Text>
            <Text style={styles.cardTitle}>{card.title}</Text>
            <Text style={styles.cardValue}>{card.value}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const PASTEL = {
  bg: "#FFF5F9",
  card: "#FFFFFF",
  border: "#F2D7EE",
  title: "#7A3F6E",
  sub: "#C08FAF",
  value: "#4A2040",
  greeting: "#B56EB5",
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PASTEL.bg,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
    marginTop: 12,
  },
  greeting: {
    fontSize: 26,
    fontWeight: "700",
    color: PASTEL.title,
    letterSpacing: 0.3,
  },
  subGreeting: {
    fontSize: 14,
    color: PASTEL.sub,
    marginTop: 4,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  card: {
    backgroundColor: PASTEL.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: PASTEL.border,
    width: "47%",
    shadowColor: "#E0AACC",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  cardEmoji: {
    fontSize: 24,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 12,
    color: PASTEL.sub,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 14,
    fontWeight: "600",
    color: PASTEL.value,
  },
});