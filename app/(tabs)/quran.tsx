import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// ── Types ─────────────────────────────────────────────────────────
type Script = "quran-uthmani" | "quran-indopak";

interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

interface Ayah {
  number: number;
  numberInSurah: number;
  text: string;
}

type Screen = "list" | "reader";

// ── Constants ─────────────────────────────────────────────────────
const BOOKMARKS_KEY = "muslimah_quran_bookmarks";
const LAST_READ_KEY = "muslimah_quran_lastread";
const SCRIPT_KEY    = "muslimah_quran_script";

const SCRIPT_OPTIONS: { key: Script; label: string; flag: string; desc: string }[] = [
  { key: "quran-uthmani", label: "Uthmani",  flag: "🇸🇦", desc: "Saudi / Medina Mushaf" },
  { key: "quran-indopak", label: "Indo-Pak", flag: "🇮🇳", desc: "India & Pakistan" },
];

// ── Surah summaries ───────────────────────────────────────────────
const SURAH_INFO: Record<number, { summary: string; period: string }> = {
  1:  { summary: "The Opening — the essence of the entire Quran, recited in every prayer. A supplication for guidance to the straight path.", period: "Early Meccan" },
  2:  { summary: "The Cow — the longest surah. Covers Islamic law, faith, the story of Adam, Bani Israel, prayer, fasting, zakat, and more.", period: "Medinan" },
  3:  { summary: "The Family of Imran — faith in the face of adversity, the birth of Maryam, Jesus, and lessons from the Battle of Uhud.", period: "Medinan" },
  4:  { summary: "The Women — laws on marriage, inheritance, justice, and the treatment of women and orphans.", period: "Medinan" },
  5:  { summary: "The Table Spread — completion of religion, dietary laws, covenants, and the last supper of Jesus.", period: "Medinan" },
  6:  { summary: "The Cattle — absolute oneness of Allah, rejecting polytheism, and the Prophet Ibrahim's journey to faith.", period: "Late Meccan" },
  7:  { summary: "The Heights — stories of Adam, Noah, Hud, Salih, Lot and Shu'ayb as warnings to those who reject truth.", period: "Late Meccan" },
  8:  { summary: "The Spoils of War — rules of war, the Battle of Badr, and the importance of unity among believers.", period: "Medinan" },
  9:  { summary: "The Repentance — the only surah without Bismillah. Deals with treaties, jihad, and hypocrisy. Revealed late in Prophethood.", period: "Medinan" },
  10: { summary: "Jonah — Allah's signs in creation, the story of Yunus, and the futility of associating partners with Allah.", period: "Late Meccan" },
  11: { summary: "Hud — stories of the prophets Hud, Salih, Ibrahim, Lot, Shu'ayb and Nuh as lessons for the Prophet ﷺ.", period: "Late Meccan" },
  12: { summary: "Joseph — described as the 'best of stories'. The complete story of Prophet Yusuf from the pit to the throne of Egypt.", period: "Late Meccan" },
  13: { summary: "The Thunder — Allah's power in nature, the Quran as truth, and the contrast between guidance and misguidance.", period: "Medinan" },
  14: { summary: "Ibrahim — gratitude to Allah, the prayer of Prophet Ibrahim for Makkah, and the fate of those who reject faith.", period: "Late Meccan" },
  15: { summary: "The Rocky Tract — the protected Quran, the creation of Adam, and the story of the people of Hijr.", period: "Late Meccan" },
  16: { summary: "The Bee — Allah's blessings in creation, especially the honey bee, and guidance through the Prophet ﷺ.", period: "Late Meccan" },
  17: { summary: "The Night Journey — the Isra' of the Prophet ﷺ, the children of Israel, and core ethical commandments.", period: "Late Meccan" },
  18: { summary: "The Cave — four stories: People of the Cave, the two gardens, Musa and Khidr, and Dhul-Qarnayn. Protection from Dajjal.", period: "Late Meccan" },
  19: { summary: "Mary — stories of Zakariyyah, the birth of Yahya, and the miraculous birth of Jesus to the Virgin Maryam.", period: "Middle Meccan" },
  20: { summary: "Ta-Ha — the call of Musa at the burning bush, his confrontation with Pharaoh, and the story of Adam and Iblis.", period: "Middle Meccan" },
  21: { summary: "The Prophets — a rapid succession of 16 prophets' stories emphasising tawhid and the coming Day of Judgment.", period: "Late Meccan" },
  22: { summary: "The Pilgrimage — Hajj, the Day of Judgment, and the permission for believers to fight in self-defence.", period: "Medinan" },
  23: { summary: "The Believers — qualities of true believers, stories of Nuh and Musa, and the certainty of resurrection.", period: "Middle Meccan" },
  24: { summary: "The Light — laws on modesty, the slander of Aisha, lowering the gaze, hijab, and purifying the community.", period: "Medinan" },
  25: { summary: "The Criterion — the Quran as the standard of truth, rebuttal of objections against the Prophet ﷺ, and qualities of the servants of Allah.", period: "Late Meccan" },
  26: { summary: "The Poets — stories of Musa, Ibrahim, Nuh, Hud, Salih, Lot and Shu'ayb, and the nature of true prophecy.", period: "Late Meccan" },
  27: { summary: "The Ant — stories of Sulayman and the Queen of Sheba, and Musa, Salih and Lot as signs of Allah's power.", period: "Late Meccan" },
  28: { summary: "The Story — the most detailed account of Musa's life from birth to the Exodus, and lessons for the Prophet ﷺ.", period: "Late Meccan" },
  29: { summary: "The Spider — the test of faith, frailty of false gods, and the stories of Ibrahim, Nuh, Lot and Shu'ayb.", period: "Late Meccan" },
  30: { summary: "The Romans — prophecy of the Roman victory, Allah's signs in creation, and the resurrection of the dead.", period: "Late Meccan" },
  31: { summary: "Luqman — wisdom of the sage Luqman to his son: gratitude, prayer, enjoining good, and forbidding evil.", period: "Late Meccan" },
  32: { summary: "The Prostration — the Quran as undoubted truth, creation of man, the night prayer, and the Day of Judgment.", period: "Late Meccan" },
  33: { summary: "The Combined Forces — the Battle of the Trench, the Prophet's marriages, hijab, and his seal of Prophethood.", period: "Medinan" },
  34: { summary: "Sheba — the kingdom of Sheba and its fall, Prophet Dawud and Sulayman, and the powerlessness of idols.", period: "Late Meccan" },
  35: { summary: "The Originator — Allah as the sole creator, the futility of idols, and the three categories of people.", period: "Late Meccan" },
  36: { summary: "Ya-Sin — the heart of the Quran. Proof of prophethood, resurrection, and Allah's power in creation.", period: "Late Meccan" },
  37: { summary: "Those Who Set the Ranks — angels in rows, the stories of Ibrahim, Ismail, Musa, Ilyas and Yunus.", period: "Early Meccan" },
  38: { summary: "Sad — the stories of Dawud, Sulayman and Ayyub as consolation for the Prophet ﷺ amid rejection.", period: "Early Meccan" },
  39: { summary: "The Groups — sincere worship of Allah alone, the Day when people are gathered in groups to heaven or hell.", period: "Late Meccan" },
  40: { summary: "The Forgiver — a believer among Pharaoh's people defends Musa, and Allah's power over those who oppress.", period: "Late Meccan" },
  41: { summary: "Explained in Detail — the Quran as a detailed guide, stories of 'Ad and Thamud, and Allah's signs.", period: "Late Meccan" },
  42: { summary: "The Consultation — revelation by Allah's command, shura in community affairs, and diversity in religion.", period: "Late Meccan" },
  43: { summary: "The Gold Adornments — the Quran in Arabic, Ibrahim's rejection of idols, and Jesus as a sign.", period: "Late Meccan" },
  44: { summary: "The Smoke — the smoke on the Day of Judgment, the people of Pharaoh, and the tree of Zaqqum.", period: "Late Meccan" },
  45: { summary: "The Crouching — Allah's signs in nature, the arrogance of those who reject them, and the Book given to Israel.", period: "Late Meccan" },
  46: { summary: "The Wind-Curved Sandhills — the story of 'Ad destroyed by wind, a jinn embracing Islam, and patience of the Prophet ﷺ.", period: "Late Meccan" },
  47: { summary: "Muhammad — rules of warfare, the fate of disbelievers and believers, and hypocrisy in the Muslim community.", period: "Medinan" },
  48: { summary: "The Victory — the Treaty of Hudaybiyyah as a clear victory, the pledge of allegiance, and the spread of Islam.", period: "Medinan" },
  49: { summary: "The Private Apartments — etiquette with the Prophet ﷺ, verifying news, reconciling Muslims, and brotherhood.", period: "Medinan" },
  50: { summary: "Qaf — the certainty of resurrection, the recording angels, and the Day of Judgment drawing near.", period: "Early Meccan" },
  51: { summary: "The Winnowing Winds — oaths by winds, stories of Ibrahim, Musa, 'Ad, Thamud, and the purpose of creation.", period: "Early Meccan" },
  52: { summary: "The Mount — oaths by Sinai and other signs, punishment of disbelievers, and reward of the righteous.", period: "Early Meccan" },
  53: { summary: "The Star — the Prophet's vision of Jibreel, rejection of goddesses, and the Day everything is accounted for.", period: "Early Meccan" },
  54: { summary: "The Moon — the splitting of the moon, stories of Nuh, 'Ad, Thamud, Lot and Pharaoh, and the Quran made easy.", period: "Early Meccan" },
  55: { summary: "The Beneficent — a litany of Allah's blessings ending with 'Which of your Lord's favours will you deny?'", period: "Early Meccan" },
  56: { summary: "The Inevitable — three groups on the Day of Judgment: the foremost, companions of the right and left.", period: "Early Meccan" },
  57: { summary: "The Iron — Allah's sovereignty, spending in His cause, the light of faith, and the asceticism of true monks.", period: "Medinan" },
  58: { summary: "The Pleading — the woman who pleads against her husband, rules of zihar divorce, and secret counsel.", period: "Medinan" },
  59: { summary: "The Exile — the expulsion of Banu Nadir, distribution of war spoils, and the 99 names of Allah.", period: "Medinan" },
  60: { summary: "The Woman to be Examined — not to befriend enemies of Allah, the example of Ibrahim, and rights of Muslim women.", period: "Medinan" },
  61: { summary: "The Ranks — Allah loves those who fight in ranks, glad tidings of Musa and Isa, and striving in Allah's cause.", period: "Medinan" },
  62: { summary: "Friday — the obligation of Jumu'ah prayer, the Prophet ﷺ sent to the unlettered, and leaving trade for prayer.", period: "Medinan" },
  63: { summary: "The Hypocrites — the characteristics and plots of hypocrites, and not letting wealth distract from Allah's remembrance.", period: "Medinan" },
  64: { summary: "Mutual Disillusion — the Day illusions are stripped away, Allah's sovereignty, and spending for His cause.", period: "Medinan" },
  65: { summary: "Divorce — detailed rulings on divorce, waiting periods, and maintaining justice with women.", period: "Medinan" },
  66: { summary: "The Prohibition — the Prophet's private matters, wives of Nuh and Lot as warnings, and Maryam as a model.", period: "Medinan" },
  67: { summary: "The Sovereignty — Allah's dominion over all, the purpose of death and life, the folly of rejecting the warner.", period: "Early Meccan" },
  68: { summary: "The Pen — the first surah to defend the Prophet's character, the story of the owners of the garden.", period: "Early Meccan" },
  69: { summary: "The Reality — vivid description of the Day of Judgment, fates of 'Ad and Thamud, and the Quran as truth.", period: "Early Meccan" },
  70: { summary: "The Ascending Stairways — the Day of Judgment, qualities of true believers, and the punishment of those who deny.", period: "Early Meccan" },
  71: { summary: "Noah — Nuh's 950-year mission, his people's stubbornness, and his final supplication.", period: "Early Meccan" },
  72: { summary: "The Jinn — a group of jinn hear the Quran and accept Islam, and the oneness of Allah is proclaimed.", period: "Early Meccan" },
  73: { summary: "The Enshrouded One — command to pray at night, the heavy word of the Quran, and patience with opponents.", period: "Early Meccan" },
  74: { summary: "The Cloaked One — the first command to warn mankind publicly, and the number 19 as a sign.", period: "Early Meccan" },
  75: { summary: "The Resurrection — the certainty of resurrection, the soul at death, and Allah's promise to explain the Quran.", period: "Early Meccan" },
  76: { summary: "The Human — creation of man from a drop, the reward of the righteous, and gratitude and patience.", period: "Early Meccan" },
  77: { summary: "The Emissaries — oaths by winds sent in succession, and repeated warnings of woe to those who deny.", period: "Early Meccan" },
  78: { summary: "The Tidings — the great news of resurrection, creation as proof of Allah's power, and the Day of Judgment.", period: "Early Meccan" },
  79: { summary: "Those Who Drag Forth — the angels who take souls, the story of Musa and Pharaoh, and the Day of Gathering.", period: "Early Meccan" },
  80: { summary: "He Frowned — the Prophet ﷺ is gently corrected for turning from a blind man who sought guidance.", period: "Early Meccan" },
  81: { summary: "The Folding Up — the universe folding at the Last Day, and the Quran as the speech of a noble messenger.", period: "Early Meccan" },
  82: { summary: "The Cleaving — the heavens split on Judgment Day, recording angels watching over every soul.", period: "Early Meccan" },
  83: { summary: "The Defrauding — a warning to those who cheat in weights and measures, and the book of the wicked.", period: "Early Meccan" },
  84: { summary: "The Splitting Asunder — the sky splitting at Allah's command, and man's toiling journey to meet his Lord.", period: "Early Meccan" },
  85: { summary: "The Mansions of the Stars — the People of the Ditch who burned believers, and Allah as the All-Forgiving.", period: "Early Meccan" },
  86: { summary: "The Night-Comer — the piercing star as a sign, man created from fluid, and the Quran as decisive.", period: "Early Meccan" },
  87: { summary: "The Most High — glorify the name of your Lord, the Quran preserved by Allah, and the eternal afterlife.", period: "Early Meccan" },
  88: { summary: "The Overwhelming — faces on the Day of Judgment, the bliss of paradise, and creation as Allah's signs.", period: "Early Meccan" },
  89: { summary: "The Dawn — oaths by the dawn, the fates of 'Ad, Thamud and Pharaoh, and the soul at peace returning to Allah.", period: "Early Meccan" },
  90: { summary: "The City — the sacred city of Makkah, man's creation in hardship, and the two paths of good and evil.", period: "Early Meccan" },
  91: { summary: "The Sun — oaths by the sun, moon and soul, and the story of Thamud who killed the she-camel of Allah.", period: "Early Meccan" },
  92: { summary: "The Night — the night and day as contrasts, the generous and the miser, and striving for Allah's pleasure.", period: "Early Meccan" },
  93: { summary: "The Morning Hours — consolation to the Prophet ﷺ: Allah has not forsaken you. Remember your blessings.", period: "Early Meccan" },
  94: { summary: "The Relief — Allah's gift of relief after hardship to the Prophet ﷺ, and with hardship comes ease.", period: "Early Meccan" },
  95: { summary: "The Fig — oaths by the fig and olive, man created in the best form, and the judgment awaiting the ungrateful.", period: "Early Meccan" },
  96: { summary: "The Clot — the very first revelation. Read! Man created from a clot. Rejection of Abu Jahl's arrogance.", period: "Early Meccan" },
  97: { summary: "The Night of Power — Laylat al-Qadr is better than a thousand months. The angels descend with Allah's decree.", period: "Early Meccan" },
  98: { summary: "The Clear Proof — the People of the Book and polytheists required clear proof before accepting the truth.", period: "Medinan" },
  99: { summary: "The Earthquake — the earth shaken violently, disclosing its burdens, and every atom's worth of deeds accounted.", period: "Medinan" },
  100: { summary: "The Courser — oaths by war horses, man's ingratitude to his Lord, and the resurrection of hearts' secrets.", period: "Early Meccan" },
  101: { summary: "The Calamity — the Day of Judgment as a great calamity, deeds weighed in the balance.", period: "Early Meccan" },
  102: { summary: "The Rivalry in World Increase — rivalry in accumulating wealth distracts until the grave. You will be questioned.", period: "Early Meccan" },
  103: { summary: "The Declining Day — by time, mankind is in loss except those who believe, do good, and urge truth and patience.", period: "Early Meccan" },
  104: { summary: "The Traducer — woe to every slanderer who amasses wealth thinking it will make him immortal.", period: "Early Meccan" },
  105: { summary: "The Elephant — Allah destroyed the Army of the Elephant with birds carrying stones. Year the Prophet ﷺ was born.", period: "Early Meccan" },
  106: { summary: "Quraysh — Allah's favour on Quraysh: safe winter and summer journeys. Worship the Lord of this House.", period: "Early Meccan" },
  107: { summary: "The Small Kindnesses — those who deny judgment neglect the orphan and the prayer, only showing off.", period: "Early Meccan" },
  108: { summary: "Abundance — Allah gave the Prophet ﷺ Al-Kawthar. Pray and sacrifice. His enemy is truly cut off.", period: "Early Meccan" },
  109: { summary: "The Disbelievers — a clear declaration: I do not worship what you worship. To you your religion, to me mine.", period: "Early Meccan" },
  110: { summary: "The Divine Support — when Allah's help and victory come, people enter Islam in multitudes. Glorify and seek forgiveness.", period: "Medinan" },
  111: { summary: "The Palm Fibre — Abu Lahab and his wife condemned. Wealth will not save those who oppose the Prophet ﷺ.", period: "Early Meccan" },
  112: { summary: "Sincerity — the purest expression of tawhid. Allah is One, Eternal, neither begets nor is begotten.", period: "Early Meccan" },
  113: { summary: "The Daybreak — seek refuge in the Lord of daybreak from created evils, darkness, and the evil of the envier.", period: "Early Meccan" },
  114: { summary: "Mankind — seek refuge in the Lord and King of mankind from the whispering devil who whispers in hearts.", period: "Early Meccan" },
};

// ── Helpers ───────────────────────────────────────────────────────
function getRevelationIcon(type: string) {
  return type === "Meccan" ? "🕌" : "🌙";
}

// ── Surah List Item ───────────────────────────────────────────────
function SurahItem({
  surah,
  isLastRead,
  onPress,
}: {
  surah: Surah;
  isLastRead: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.surahCard, isLastRead && styles.surahCardLastRead]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.numBadge}>
        <Text style={styles.numText}>{surah.number}</Text>
      </View>
      <View style={styles.surahInfo}>
        <View style={styles.surahRow}>
          <Text style={styles.surahEnglish}>{surah.englishName}</Text>
          {isLastRead && (
            <View style={styles.lastReadTag}>
              <Text style={styles.lastReadTagText}>Last Read</Text>
            </View>
          )}
        </View>
        <Text style={styles.surahMeaning}>{surah.englishNameTranslation}</Text>
        <Text style={styles.surahMeta}>
          {getRevelationIcon(surah.revelationType)} {surah.revelationType} • {surah.numberOfAyahs} verses
        </Text>
      </View>
      <Text style={styles.surahArabic}>{surah.name}</Text>
    </TouchableOpacity>
  );
}

// ── Ayah Item ─────────────────────────────────────────────────────
function AyahItem({
  arabic,
  translation,
  numberInSurah,
  isBookmarked,
  showTranslation,
  onBookmark,
}: {
  arabic: string;
  translation: string;
  numberInSurah: number;
  isBookmarked: boolean;
  showTranslation: boolean;
  onBookmark: () => void;
}) {
  return (
    <View style={[styles.ayahCard, isBookmarked && styles.ayahCardBookmarked]}>
      <View style={styles.ayahHeader}>
        <View style={styles.ayahNumBadge}>
          <Text style={styles.ayahNum}>{numberInSurah}</Text>
        </View>
        <TouchableOpacity onPress={onBookmark} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.bookmarkIcon}>{isBookmarked ? "🔖" : "🏷️"}</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.ayahArabic}>{arabic}</Text>
      {showTranslation && translation ? (
        <>
          <View style={styles.ayahDivider} />
          <Text style={styles.ayahTranslation}>{translation}</Text>
        </>
      ) : null}
    </View>
  );
}

// ── Main Component ────────────────────────────────────────────────
export default function QuranScreen() {
  const [screen, setScreen] = useState<Screen>("list");
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [filtered, setFiltered] = useState<Surah[]>([]);
  const [search, setSearch] = useState("");
  const [loadingList, setLoadingList] = useState(true);

  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  const [arabicAyahs, setArabicAyahs] = useState<Ayah[]>([]);
  const [translationAyahs, setTranslationAyahs] = useState<Ayah[]>([]);
  const [loadingReader, setLoadingReader] = useState(false);

  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [lastRead, setLastRead] = useState<number | null>(null);
  const [showTranslation, setShowTranslation] = useState(true);
  const [script, setScript] = useState<Script>("quran-uthmani");

  // ── Load persisted data ─────────────────────────────────────────
  useEffect(() => {
    AsyncStorage.multiGet([BOOKMARKS_KEY, LAST_READ_KEY, SCRIPT_KEY]).then((pairs) => {
      if (pairs[0][1]) setBookmarks(JSON.parse(pairs[0][1]));
      if (pairs[1][1]) setLastRead(JSON.parse(pairs[1][1]));
      if (pairs[2][1]) setScript(JSON.parse(pairs[2][1]) as Script);
    });
  }, []);

  const saveBookmarks = (updated: string[]) => {
    setBookmarks(updated);
    AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
  };

  const saveLastRead = (surahNum: number) => {
    setLastRead(surahNum);
    AsyncStorage.setItem(LAST_READ_KEY, JSON.stringify(surahNum));
  };

  const changeScript = (s: Script) => {
    setScript(s);
    AsyncStorage.setItem(SCRIPT_KEY, JSON.stringify(s));
  };

  // ── Fetch surah list ────────────────────────────────────────────
  useEffect(() => {
    fetch("https://api.alquran.cloud/v1/surah")
      .then((r) => r.json())
      .then((data) => {
        setSurahs(data.data);
        setFiltered(data.data);
        setLoadingList(false);
      })
      .catch(() => setLoadingList(false));
  }, []);

  // ── Search filter ───────────────────────────────────────────────
  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      q
        ? surahs.filter(
            (s) =>
              s.englishName.toLowerCase().includes(q) ||
              s.englishNameTranslation.toLowerCase().includes(q) ||
              String(s.number).includes(q)
          )
        : surahs
    );
  }, [search, surahs]);

  // ── Re-fetch when script changes inside reader ──────────────────
  useEffect(() => {
    if (screen === "reader" && selectedSurah) {
      fetchSurah(selectedSurah);
    }
  }, [script]);

  // ── Fetch surah content ─────────────────────────────────────────
  const fetchSurah = async (surah: Surah) => {
    setLoadingReader(true);
    try {
      const [arabicRes, transRes] = await Promise.all([
        fetch(`https://api.alquran.cloud/v1/surah/${surah.number}/${script}`),
        fetch(`https://api.alquran.cloud/v1/surah/${surah.number}/en.asad`),
      ]);
      const [arabicData, transData] = await Promise.all([
        arabicRes.json(),
        transRes.json(),
      ]);
      setArabicAyahs(arabicData.data.ayahs);
      setTranslationAyahs(transData.data.ayahs);
    } catch {
      // fail silently
    } finally {
      setLoadingReader(false);
    }
  };

  const openSurah = async (surah: Surah) => {
    setSelectedSurah(surah);
    setScreen("reader");
    saveLastRead(surah.number);
    await fetchSurah(surah);
  };

  const toggleBookmark = (surahNum: number, ayahNum: number) => {
    const key = `${surahNum}:${ayahNum}`;
    const updated = bookmarks.includes(key)
      ? bookmarks.filter((b) => b !== key)
      : [...bookmarks, key];
    saveBookmarks(updated);
  };

  // ── Surah List Screen ───────────────────────────────────────────
  if (screen === "list") {
    return (
      <SafeAreaView style={styles.safe}>
        {/* Header */}
        <View style={styles.listHeader}>
          <View>
            <Text style={styles.title}>Al-Qurʾān 📖</Text>
            <Text style={styles.subtitle}>114 Surahs • Muhammad Asad translation</Text>
          </View>
          <View style={styles.bookmarkCountBadge}>
            <Text style={styles.bookmarkCountText}>🔖 {bookmarks.length}</Text>
          </View>
        </View>

        {/* Script selector */}
        <View style={styles.scriptRow}>
          {SCRIPT_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[styles.scriptChip, script === opt.key && styles.scriptChipActive]}
              onPress={() => changeScript(opt.key)}
            >
              <Text style={styles.scriptFlag}>{opt.flag}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.scriptLabel, script === opt.key && styles.scriptLabelActive]}>
                  {opt.label}
                </Text>
                <Text style={styles.scriptDesc}>{opt.desc}</Text>
              </View>
              {script === opt.key && (
                <Text style={styles.scriptCheck}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search surah name or number..."
            placeholderTextColor={C.sub}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Text style={styles.searchClear}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {loadingList ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={C.accent} />
            <Text style={styles.loadingText}>Loading surahs…</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(s) => String(s.number)}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <SurahItem
                surah={item}
                isLastRead={lastRead === item.number}
                onPress={() => openSurah(item)}
              />
            )}
          />
        )}
      </SafeAreaView>
    );
  }

  // ── Reader Screen ───────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe}>
      {/* Reader header */}
      <View style={styles.readerHeader}>
        <TouchableOpacity onPress={() => setScreen("list")} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.readerTitleBlock}>
          <Text style={styles.readerTitle}>{selectedSurah?.englishName}</Text>
          <Text style={styles.readerArabicTitle}>{selectedSurah?.name}</Text>
        </View>
        <TouchableOpacity
          style={[styles.transToggle, showTranslation && styles.transToggleActive]}
          onPress={() => setShowTranslation((v) => !v)}
        >
          <Text style={[styles.transToggleText, showTranslation && styles.transToggleTextActive]}>
            EN
          </Text>
        </TouchableOpacity>
      </View>

      {loadingReader ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={C.accent} />
          <Text style={styles.loadingText}>Loading surah…</Text>
        </View>
      ) : (
        <FlatList
          data={arabicAyahs}
          keyExtractor={(a) => String(a.numberInSurah)}
          contentContainerStyle={styles.readerContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View>
              {/* ── Surah info card ── */}
              <View style={styles.surahInfoCard}>
                {/* Badges row */}
                <View style={styles.revelationRow}>
                  <View style={styles.revelationBadge}>
                    <Text style={styles.revelationIcon}>
                      {getRevelationIcon(selectedSurah?.revelationType ?? "")}
                    </Text>
                    <Text style={styles.revelationLabel}>
                      {selectedSurah?.revelationType}
                    </Text>
                  </View>
                  <View style={styles.periodBadge}>
                    <Text style={styles.periodText}>
                      {SURAH_INFO[selectedSurah?.number ?? 1]?.period ?? ""}
                    </Text>
                  </View>
                  <View style={styles.ayahCountBadge}>
                    <Text style={styles.ayahCountText}>
                      {selectedSurah?.numberOfAyahs} verses
                    </Text>
                  </View>
                </View>

                {/* Arabic name */}
                <Text style={styles.infoSurahArabic}>{selectedSurah?.name}</Text>
                <Text style={styles.infoSurahEnglish}>{selectedSurah?.englishName}</Text>
                <Text style={styles.infoSurahMeaning}>
                  "{selectedSurah?.englishNameTranslation}"
                </Text>

                <View style={styles.infoDivider} />

                {/* Summary */}
                <Text style={styles.infoSummaryTitle}>About this Surah</Text>
                <Text style={styles.infoSummary}>
                  {SURAH_INFO[selectedSurah?.number ?? 1]?.summary ?? ""}
                </Text>

                {/* Script indicator */}
                <View style={styles.scriptIndicator}>
                  <Text style={styles.scriptIndicatorText}>
                    {script === "quran-uthmani" ? "🇸🇦 Uthmani Script" : "🇮🇳 Indo-Pak Script"}
                  </Text>
                </View>
              </View>

              {/* Bismillah — except Surah 9 */}
              {selectedSurah?.number !== 9 && (
                <View style={styles.bismillahCard}>
                  <Text style={styles.bismillahText}>
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </Text>
                  <Text style={styles.bismillahTrans}>
                    In the name of Allah, the Most Gracious, the Most Merciful
                  </Text>
                </View>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <AyahItem
              arabic={item.text}
              translation={translationAyahs[item.numberInSurah - 1]?.text ?? ""}
              numberInSurah={item.numberInSurah}
              showTranslation={showTranslation}
              isBookmarked={bookmarks.includes(
                `${selectedSurah?.number}:${item.numberInSurah}`
              )}
              onBookmark={() =>
                toggleBookmark(selectedSurah!.number, item.numberInSurah)
              }
            />
          )}
        />
      )}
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
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  loadingText: { fontSize: 14, color: C.sub },

  // ── List ───────────────────────────────────────────────────────
  listHeader: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "flex-start", paddingHorizontal: 20,
    paddingTop: 16, paddingBottom: 10,
  },
  title: { fontSize: 26, fontWeight: "700", color: C.text },
  subtitle: { fontSize: 12, color: C.sub, marginTop: 2 },
  bookmarkCountBadge: {
    backgroundColor: C.accentLight, borderRadius: 12,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  bookmarkCountText: { fontSize: 13, color: C.text, fontWeight: "600" },

  // Script selector
  scriptRow: {
    flexDirection: "row", gap: 10,
    paddingHorizontal: 20, marginBottom: 12,
  },
  scriptChip: {
    flex: 1, flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: C.card, borderRadius: 14, borderWidth: 1.5,
    borderColor: C.border, padding: 10,
  },
  scriptChipActive: { backgroundColor: C.accentLight, borderColor: C.accent },
  scriptFlag: { fontSize: 20 },
  scriptLabel: { fontSize: 13, fontWeight: "700", color: C.sub },
  scriptLabelActive: { color: C.text },
  scriptDesc: { fontSize: 10, color: C.sub },
  scriptCheck: { fontSize: 14, color: C.accent, fontWeight: "700" },

  // Search
  searchBox: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: C.card, borderRadius: 14,
    borderWidth: 1.5, borderColor: C.border,
    marginHorizontal: 20, marginBottom: 12,
    paddingHorizontal: 14, paddingVertical: 10, gap: 8,
  },
  searchIcon: { fontSize: 16 },
  searchInput: { flex: 1, fontSize: 14, color: C.value },
  searchClear: { fontSize: 14, color: C.sub, paddingLeft: 4 },
  listContent: { paddingHorizontal: 20, paddingBottom: 40 },

  // Surah card
  surahCard: {
    backgroundColor: C.card, borderRadius: 16,
    borderWidth: 1.5, borderColor: C.border,
    padding: 14, marginBottom: 10,
    flexDirection: "row", alignItems: "center", gap: 12,
    shadowColor: "#E0AACC", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 4, elevation: 2,
  },
  surahCardLastRead: { borderColor: C.accent, backgroundColor: C.accentLight },
  numBadge: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: C.accentLight, borderWidth: 1,
    borderColor: C.border, alignItems: "center", justifyContent: "center",
  },
  numText: { fontSize: 14, fontWeight: "700", color: C.text },
  surahInfo: { flex: 1 },
  surahRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
  surahEnglish: { fontSize: 15, fontWeight: "700", color: C.value },
  lastReadTag: {
    backgroundColor: C.accent, borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 1,
  },
  lastReadTagText: { fontSize: 9, color: "#FFF", fontWeight: "700" },
  surahMeaning: { fontSize: 11, color: C.sub, marginBottom: 2 },
  surahMeta: { fontSize: 10, color: C.sub },
  surahArabic: { fontSize: 18, color: C.accent, fontWeight: "600" },

  // ── Reader ─────────────────────────────────────────────────────
  readerHeader: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: C.border, gap: 10,
  },
  backBtn: {
    backgroundColor: C.accentLight, borderRadius: 10,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  backBtnText: { fontSize: 13, color: C.text, fontWeight: "600" },
  readerTitleBlock: { flex: 1, alignItems: "center" },
  readerTitle: { fontSize: 16, fontWeight: "700", color: C.value },
  readerArabicTitle: { fontSize: 14, color: C.accent },
  transToggle: {
    backgroundColor: C.card, borderRadius: 10,
    borderWidth: 1.5, borderColor: C.border,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  transToggleActive: { backgroundColor: C.accent, borderColor: C.accent },
  transToggleText: { fontSize: 12, fontWeight: "700", color: C.sub },
  transToggleTextActive: { color: "#FFF" },
  readerContent: { paddingHorizontal: 16, paddingBottom: 48, paddingTop: 8 },

  // Surah info card
  surahInfoCard: {
    backgroundColor: C.card, borderRadius: 18,
    borderWidth: 1.5, borderColor: C.border,
    padding: 18, marginBottom: 12,
    shadowColor: "#E0AACC", shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15, shadowRadius: 8, elevation: 3,
  },
  revelationRow: {
    flexDirection: "row", gap: 8, marginBottom: 14, flexWrap: "wrap",
  },
  revelationBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: C.accentLight, borderRadius: 10,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  revelationIcon: { fontSize: 13 },
  revelationLabel: { fontSize: 12, color: C.text, fontWeight: "600" },
  periodBadge: {
    backgroundColor: "#FFF8E7", borderRadius: 10,
    borderWidth: 1, borderColor: "#FFE0B2",
    paddingHorizontal: 10, paddingVertical: 4,
  },
  periodText: { fontSize: 12, color: "#E65100", fontWeight: "600" },
  ayahCountBadge: {
    backgroundColor: "#F0FFF4", borderRadius: 10,
    borderWidth: 1, borderColor: "#A5D6A7",
    paddingHorizontal: 10, paddingVertical: 4,
  },
  ayahCountText: { fontSize: 12, color: "#2E7D32", fontWeight: "600" },
  infoSurahArabic: {
    fontSize: 28, color: C.text, fontWeight: "700",
    textAlign: "center", lineHeight: 44, marginBottom: 4,
  },
  infoSurahEnglish: {
    fontSize: 18, fontWeight: "700", color: C.value,
    textAlign: "center", marginBottom: 2,
  },
  infoSurahMeaning: {
    fontSize: 13, color: C.sub, textAlign: "center",
    fontStyle: "italic", marginBottom: 14,
  },
  infoDivider: { height: 1, backgroundColor: C.border, marginBottom: 12 },
  infoSummaryTitle: {
    fontSize: 12, fontWeight: "700", color: C.accent,
    textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6,
  },
  infoSummary: { fontSize: 13, color: C.value, lineHeight: 20, marginBottom: 12 },
  scriptIndicator: {
    alignSelf: "flex-start", backgroundColor: C.accentLight,
    borderRadius: 8, borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  scriptIndicatorText: { fontSize: 11, color: C.text, fontWeight: "600" },

  // Bismillah
  bismillahCard: {
    backgroundColor: C.accentLight, borderRadius: 16,
    borderWidth: 1, borderColor: C.border,
    padding: 20, alignItems: "center", marginBottom: 12,
  },
  bismillahText: {
    fontSize: 22, color: C.text, fontWeight: "700",
    textAlign: "center", lineHeight: 36, marginBottom: 6,
  },
  bismillahTrans: { fontSize: 12, color: C.sub, textAlign: "center", fontStyle: "italic" },

  // Ayah card
  ayahCard: {
    backgroundColor: C.card, borderRadius: 14,
    borderWidth: 1.5, borderColor: C.border,
    padding: 16, marginBottom: 10,
  },
  ayahCardBookmarked: { borderColor: C.accent, backgroundColor: C.accentLight },
  ayahHeader: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 12,
  },
  ayahNumBadge: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: C.accentLight, borderWidth: 1,
    borderColor: C.border, alignItems: "center", justifyContent: "center",
  },
  ayahNum: { fontSize: 12, fontWeight: "700", color: C.text },
  bookmarkIcon: { fontSize: 18 },
  ayahArabic: {
    fontSize: 22, color: C.value, textAlign: "right",
    lineHeight: 40, fontWeight: "500", marginBottom: 10,
  },
  ayahDivider: { height: 1, backgroundColor: C.border, marginBottom: 10 },
  ayahTranslation: { fontSize: 13, color: C.sub, lineHeight: 20, fontStyle: "italic" },
});