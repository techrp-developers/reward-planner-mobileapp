import { queryClient as offersClient } from '../../../ads/../../query/queryClient';
import { EMPLOYEE_OFFERS_QUERY_ROOT } from '../../../ads/queryKeys';
import EmployeeAds from '../../../ads/EmployeeAds';
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import LinearGradient from "./FitnessGradient";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import Svg, { Rect, Line, Text as SvgText } from "react-native-svg";


import type { DailyData } from "../../navigation/type";
import { fetchUserInfo } from "../../../common/auth/api/AuthAPI";
import {
  useDashboardQuery,
  useFitnessStreakQuery,
  useTodaySummaryQuery,
  useWeeklyProgressQuery,
} from "../../api/useFitnessQueries";
import { useStepTracker } from "../StepCode/useStepTracker";
import GoalCelebrationScreen from "./GoalCelebrationScreen";
import { useHideFitnessTabBar } from "./FitnessTabBar";
import StatusBarShield from "./StatusBarShield";
import GoalReachedScreen from "./GoalReachedScreen";
import TodayGoalCompletedScreen from "./TodayGoalCompletedScreen";
import type { GoalSyncData } from "../../api/Stepsapi";
import WeeklyGraph from "./WeeklyGraph";
import { daylight, steel, useStepStyles } from "../../utils/useStepTheme";
import { RESPONSIVE } from "../../utils/theme";
import { useTranslation } from "react-i18next";
import { dashboardStepCount } from "../../utils/stepData";
import i18n from "../../../../i18n";


// ─── Theme ────────────────────────────────────────────────────────────────────
const C_LIGHT = {
  bg: daylight.bg,
  card: "#FFFFFF",
  ink: daylight.ink,
  muted: daylight.muted,
  blue: daylight.blue,
  purple: daylight.blue,
  border: daylight.edge,
  shadow: "#4664A5",
  chip: daylight.tint,
  calorieFg: "#FF743A",
  calorieBg: "#FFEDE3",
  distanceFg: daylight.blue,
  distanceBg: daylight.tint,
  timeFg: "#F5A524",
  timeBg: "#FFF3D6",
  streakFg: "#FF3775",
  streakBg: "#FFE6EE",
  dot: "#F1F4FB",
  dotToday: daylight.tint,
  onAccent: "#FFFFFF",
};


type Palette = typeof C_LIGHT;


const C_DARK: Palette = {
  bg: steel.bg,
  card: steel.panel,
  ink: steel.ink,
  muted: steel.muted,
  blue: steel.blue,
  purple: steel.silver,
  border: "rgba(159,202,235,0.14)",
  shadow: "#02030A",
  chip: "rgba(159,202,235,0.16)",
  calorieFg: steel.blue,
  calorieBg: "rgba(159,202,235,0.16)",
  distanceFg: steel.silver,
  distanceBg: "rgba(159,202,235,0.16)",
  timeFg: "#FFC24D",
  timeBg: "rgba(159,202,235,0.16)",
  streakFg: steel.blue,
  streakBg: "rgba(159,202,235,0.16)",
  dot: steel.raised,
  dotToday: "rgba(159,202,235,0.20)",
  onAccent: steel.bg,
};


const shadow = (color: string) => ({
  shadowColor: color,
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 5 },
  elevation: 3,
} as const);


const useDashStyles = () => useStepStyles(C_LIGHT, C_DARK, createStyles);


const localDateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;


const parseLocalDate = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};


// Same estimates the app sends in the sync payload (StepTrackerContext
// buildPayload), so they match what the server stores after the next sync.
const estimateFromSteps = (steps: number) => ({
  distance_km: Number((steps * 0.0008).toFixed(2)),
  calories: Math.round(steps * 0.04),
  active_minutes: steps > 0 ? Math.max(1, Math.floor(steps / 1000)) : 0,
});


// ─── Step ring ────────────────────────────────────────────────────────────────
interface RingProps {
  steps: number;
  goal: number;
  size: number;
  numberFmt: Intl.NumberFormat;
}


const StepRing = React.memo(({ steps, goal, size, numberFmt }: RingProps) => {
  const { t: tx } = useTranslation();
  const { styles, isDark } = useDashStyles();
  const outer = size;
  const c = size / 2;
  const r = size * 0.36;
  const hasGoal = goal > 0;
  const percent = hasGoal ? Math.round((steps / goal) * 100) : 0;
  // Visible fill is clamped; the step count itself is never capped.
  const fill = hasGoal ? Math.max(0, Math.min(steps / goal, 1)) : 0;




  return (
    <View
      style={{ width: outer, height: outer }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${numberFmt.format(steps)} ${tx("stepCounter:dashboard.steps")}`}
      accessibilityValue={hasGoal ? { text: tx("stepCounter:dashboard.goalProgress", { percent }) } : undefined}
    >
      <Svg width={size} height={size}>
        {Array.from({ length: 49 }, (_, i) => {
          const angle = -135 + i * 270 / 48;
          const lit = i < Math.round(fill * 49);
          return (
            <Rect key={i} x={c - size * 0.011} y={c - r}
              width={size * 0.022} height={size * 0.067} rx={2}
              rotation={angle} originX={c} originY={c}
              fill={lit ? (isDark ? steel.silver : daylight.silver) : (isDark ? "#394552" : daylight.edge)}
              stroke={lit ? "rgba(219,230,248,0.12)" : "transparent"} strokeWidth={4} />
          );
        })}
        {hasGoal && [0, 1, 2, 3, 4].map(i => {
          const angle = (-135 + i * 67.5) * Math.PI / 180;
          const dx = Math.sin(angle) * size;
          const dy = -Math.cos(angle) * size;
          return (
            <React.Fragment key={i}>
              <Line x1={c + dx * .38} y1={c + dy * .38}
                x2={c + dx * .42} y2={c + dy * .42} stroke="#778798" />
              <SvgText x={c + dx * .46} y={c + dy * .46 + 4}
                textAnchor="middle" fill={isDark ? steel.muted : daylight.muted} fontSize={11} fontWeight="700">
                {numberFmt.format(Math.round(goal * i / 4))}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
      <View style={[styles.ringInner, { width: size * .56, left: size * .22, top: size * .24, height: size * .52 }]}>
        <Text style={styles.ringLabel} maxFontSizeMultiplier={1.3}>
          {tx("stepCounter:dashboard.steps")}
        </Text>
        <Text style={[styles.ringSteps, { fontSize: Math.round(size * .15) }]}
          numberOfLines={1} adjustsFontSizeToFit>
          {numberFmt.format(steps)}
        </Text>
        <Text style={styles.ringGoal} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>
          {hasGoal ? (
            <>
              {tx("stepCounter:dashboard.goalSuffix", { goal: numberFmt.format(goal) })}
            </>
          ) : (
            tx("stepCounter:dashboard.noGoal")
          )}
        </Text>
        {hasGoal && (
          <View style={styles.ringPill}>
            <Text style={styles.ringPillText} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
              {percent === 0 && fill > 0 ? '<1' : numberFmt.format(percent)}%
            </Text>
          </View>
        )}
      </View>
    </View>
  );
});


const StatCard = React.memo(
  ({ icon, color, bg, value, unit, label }: {
    icon: string; color: string; bg: string; value: string; unit: string; label: string;
  }) => {
    const { styles } = useDashStyles();
    return (
      <View style={styles.statCard} accessible accessibilityLabel={`${label}: ${value} ${unit}`}>
        <View style={[styles.statIcon, { backgroundColor: bg }]}>
          <MaterialCommunityIcons name={icon} size={22} color={color} />
        </View>
        <View style={styles.statText}>
          <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>
            {value}
          </Text>
          <Text style={styles.statUnit} numberOfLines={1} maxFontSizeMultiplier={1.3}>{unit}</Text>
        </View>
      </View>
    );
  },
);


// ─── Streak card ──────────────────────────────────────────────────────────────
// Weekday circles come from the dated weekly-progress data (steps ≥ goal for
// that date — the same rule the backend calendar uses), never from the
// streak count. Without a goal they stay neutral.
const StreakCard = React.memo(
  ({ streak, days, stacked }: { streak: number; days: DailyData[]; stacked: boolean }) => {
    const { t: tx, i18n: i18nInstance } = useTranslation();
    const { palette: C, styles } = useDashStyles();
    const lang = i18nInstance.language;
    const narrow = useMemo(() => new Intl.DateTimeFormat(lang, { weekday: "narrow" }), [lang]);
    return (
      <View style={[styles.card, styles.streakCard, stacked && styles.streakStacked]}>
        <View style={styles.streakLeft}>
          <View style={styles.streakIcon}>
            <MaterialCommunityIcons name="fire" size={28} color={C.streakFg} />
          </View>
          <View style={styles.flexShrink}>
            <Text style={styles.streakValue} maxFontSizeMultiplier={1.3}>
              {streak}{" "}
              <Text style={styles.streakUnit}>{tx("stepCounter:dashboard.dayStreak")}</Text>
            </Text>
            <Text style={styles.streakMsg}>
              {streak > 0 ? tx("stepCounter:dashboard.keepItGoing") : tx("stepCounter:dashboard.startStreak")}
            </Text>
          </View>
        </View>
        {days.length > 0 && (
          <View style={styles.streakDots}>
            {days.map(d => {
              const label = narrow.format(parseLocalDate(d.key ?? ""));
              return (
                <View
                  key={d.key}
                  style={[styles.streakDot, d.done && styles.streakDotDone, !d.done && d.isToday && styles.streakDotToday]}
                  accessible
                  accessibilityLabel={`${d.day} ${d.date}, ${tx(d.done ? "stepCounter:dashboard.goalMet" : "stepCounter:dashboard.goalNotMet")}`}
                >
                  {d.done ? (
                    <MaterialCommunityIcons name="check" size={14} color={C.onAccent} />
                  ) : (
                    <Text style={[styles.streakDotText, d.isToday && styles.streakDotTextToday]}>{label}</Text>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  },
);


// ─── Main Dashboard ───────────────────────────────────────────────────────────
const Dashboard: React.FC = () => {
  const { t: tx } = useTranslation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const lang = i18n.language;
  const { palette: C, styles, isDark } = useDashStyles();


  // Kept in state and refreshed on focus so the header/week roll over at midnight.
  const [today, setToday] = useState(() => new Date());


  const pad = RESPONSIVE.horizontalPadding;
  const contentWidth = Math.min(width - pad * 2, 560);
  const ringSize = Math.round(Math.min(contentWidth - 12, 356));


  // ── Queries ──────────────────────────────────────────────────────────────
  const userInfoQuery = useQuery({
    queryKey: ["user-info"],
    queryFn: fetchUserInfo,
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    retry: 1,
  });


  const {
    steps: liveSteps,
    stepDataState,
    celebrationData,
    dismissCelebration,
    refreshSteps,
  } = useStepTracker();








  // Goal completion shows two overlays in sequence: GoalReachedScreen (quick
  // "Target Reached!" recap) first, then Continue advances to the fuller
  // TodayGoalCompletedScreen (Plan Overview + full summary).
  const [goalReachedData, setGoalReachedData] = useState<GoalSyncData | null>(null);
  const [summaryData, setSummaryData] = useState<GoalSyncData | null>(null);


  const handleDismissCelebration = useCallback(() => {
    if (celebrationData?.planOverview && celebrationData?.overallSummary) {
      setGoalReachedData(celebrationData);
    }
    dismissCelebration();
  }, [celebrationData, dismissCelebration]);


  const handleContinueFromGoalReached = useCallback(() => {
    setSummaryData(goalReachedData);
    setGoalReachedData(null);
  }, [goalReachedData]);


  const handleDismissSummary = useCallback(() => setSummaryData(null), []);


  // The celebrations are full-screen; keep the RP Move tab bar out of the way.
  useHideFitnessTabBar(!!celebrationData || !!goalReachedData || !!summaryData);


  const dashboardQuery = useDashboardQuery();
  const summaryQuery = useTodaySummaryQuery();
  const weeklyQuery = useWeeklyProgressQuery();
  const streakQuery = useFitnessStreakQuery();


  const { refetch: refetchDashboard } = dashboardQuery;
  const { refetch: refetchSummary } = summaryQuery;
  const { refetch: refetchWeekly } = weeklyQuery;
  const { refetch: refetchStreak } = streakQuery;
  const [refreshing, setRefreshing] = useState(false);
  const refreshDashboard = useCallback(async () => {
    setToday(new Date());
    await Promise.allSettled([
      refreshSteps(), refetchDashboard(), refetchSummary(),
      refetchWeekly(), refetchStreak(),
    ]);
  }, [refreshSteps, refetchDashboard, refetchSummary, refetchWeekly, refetchStreak]);


  useFocusEffect(useCallback(() => {
    void refreshDashboard();
    const interval = setInterval(() => { void refreshDashboard(); }, 60_000);
    return () => clearInterval(interval);
  }, [refreshDashboard]));


  const handlePullRefresh = useCallback(async () => {
    void offersClient.invalidateQueries({ queryKey: EMPLOYEE_OFFERS_QUERY_ROOT }, { cancelRefetch: false });
    setRefreshing(true);
    try { await refreshDashboard(); } finally { setRefreshing(false); }
  }, [refreshDashboard]);


  // ── Derived data ──────────────────────────────────────────────────────────
  const numberFmt = useMemo(() => new Intl.NumberFormat(lang), [lang]);
  const decimalFmt = useMemo(
    () => new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    [lang],
  );
  const dateLabel = useMemo(
    () => new Intl.DateTimeFormat(lang, { weekday: "long", month: "short", day: "numeric" }).format(today),
    [lang, today],
  );


  const firstName = useMemo(() => {
    const u = userInfoQuery.data;
    const name = u?.user?.first_name || u?.user?.name || u?.name;
    return name ? String(name).trim().split(/\s+/)[0] : null;
  }, [userInfoQuery.data]);


  // Render the hero only once user-info has settled so the wrong runner never flashes.


  const server = summaryQuery.data?.data ?? null;
  const dashboardData = dashboardQuery.data?.data ?? null;
  // Preserve synced activity when HealthKit returns no data or read access is restricted.
  const liveReadOk = stepDataState === "ok" || stepDataState === "no_steps_today";


  const currentSteps = dashboardStepCount(liveReadOk ? liveSteps : null, server?.steps, dashboardData?.today_steps);
  const goalSteps = server?.goal_steps || dashboardData?.goal_steps || 0;


  const metrics = useMemo(() => {
    // Prefer the server's stored metrics; only when live steps are ahead of
    // the last sync use the same estimate the next sync will store.
    if (server && server.steps >= currentSteps) {
      return { calories: server.calories, distance_km: server.distance_km, active_minutes: server.active_minutes };
    }
    return estimateFromSteps(currentSteps);
  }, [server, currentSteps]);


  const weekDays = useMemo<DailyData[]>(() => {
    const items = weeklyQuery.data?.data ?? [];
    const todayKey = localDateKey(today);
    const fmt = new Intl.DateTimeFormat(lang, { weekday: "short" });
    return items
      .filter(item => /^\d{4}-\d{2}-\d{2}$/.test(item.date))
      .map(item => {
        const date = parseLocalDate(item.date);
        const isToday = item.date === todayKey;
        // Today's bar uses the same live count as the ring.
        const steps = isToday ? currentSteps : item.steps;
        const ratio = goalSteps > 0 ? steps / goalSteps : 0;
        return {
          key: item.date,
          day: fmt.format(date),
          date: date.getDate(),
          progress: ratio,
          percent: Math.round(ratio * 100),
          done: goalSteps > 0 && steps >= goalSteps,
          isToday,
        };
      });
  }, [weeklyQuery.data, today, lang, currentSteps, goalSteps]);


  const streakCount = Number(streakQuery.data?.data?.current_streak) || 0;


  const hasAnyData = liveReadOk || Boolean(server) || Boolean(dashboardData);
  const isLoading = !hasAnyData && (summaryQuery.isPending || dashboardQuery.isPending);


  const errorMsg =
    dashboardQuery.data?.message ||
    summaryQuery.data?.message ||
    (dashboardQuery.error || summaryQuery.error ? i18n.t("stepCounter:r2.failedToLoadDashboard") : "");


  const handleRetry = useCallback(() => {
    refreshSteps();
    dashboardQuery.refetch();
    summaryQuery.refetch();
    weeklyQuery.refetch();
    streakQuery.refetch();
  }, [dashboardQuery, refreshSteps, summaryQuery, weeklyQuery, streakQuery]);


  const handleViewMore = useCallback(() => navigation.navigate("PlanProcess"), [navigation]);


  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>
      <StatusBar translucent backgroundColor="transparent" barStyle={isDark ? "light-content" : "dark-content"} />


      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handlePullRefresh} tintColor={C.blue} />} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {/* ── Hero ── */}
        <LinearGradient colors={isDark ? steel.backdrop : daylight.backdrop} style={{ paddingTop: insets.top + 12, paddingHorizontal: pad }}>
          <View style={styles.heroHeader}>
            <View style={styles.flexShrink}>
              <Text style={styles.hello} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.25}>
                {firstName ? tx("stepCounter:dashboard.hello", { name: firstName }) : tx("stepCounter:dashboard.helloNoName")}
              </Text>
              <Text style={styles.date} maxFontSizeMultiplier={1.3}>{dateLabel}</Text>
            </View>
          </View>
          {!isLoading && !(errorMsg && !hasAnyData) && (
            <>
              <View style={styles.section}>
                <Text style={styles.tag}>01</Text>
                <Text style={styles.sectionTitle}>{tx("stepCounter:plan.today")}</Text>
              </View>
              <LinearGradient colors={isDark ? ["#303944", "#171E26", "#0E151D"] : ["#FFFFFF", "#F5F9FC", "#EDF2F6"]} style={[styles.ringWrap, { width: contentWidth }]}>
                <StepRing steps={currentSteps} goal={goalSteps} size={ringSize} numberFmt={numberFmt} />
              </LinearGradient>
            </>
          )}
        </LinearGradient>

        <View style={[styles.body, { paddingHorizontal: pad }]}>
          <View style={[styles.content, { maxWidth: contentWidth }]}>
            {isLoading ? (
              <View style={[styles.card, styles.stateBox]}>
                <ActivityIndicator color={C.blue} size="large" />
                <Text style={styles.stateText}>{tx("stepCounter:dashboard.loadingYourMovement")}</Text>
              </View>
            ) : errorMsg && !hasAnyData ? (
              <View style={[styles.card, styles.stateBox]}>
                <Text style={styles.stateText}>{errorMsg}</Text>
                <TouchableOpacity onPress={handleRetry} style={styles.retryBtn} accessibilityRole="button">
                  <Text style={styles.retryText}>{tx("stepCounter:dashboard.retry")}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.statRow}>
                  <StatCard
                    icon="fire"
                    color={C.calorieFg}
                    bg={C.calorieBg}
                    value={numberFmt.format(Math.round(metrics.calories))}
                    unit={tx("stepCounter:dashboard.kcal")}
                    label={tx("stepCounter:dashboard.calories")}
                  />
                  <StatCard
                    icon="map-marker"
                    color={C.distanceFg}
                    bg={C.distanceBg}
                    value={decimalFmt.format(metrics.distance_km)}
                    unit={tx("stepCounter:dashboard.km")}
                    label={tx("stepCounter:dashboard.distance")}
                  />
                  <StatCard
                    icon="clock-outline"
                    color={C.timeFg}
                    bg={C.timeBg}
                    value={numberFmt.format(Math.round(metrics.active_minutes))}
                    unit={tx("stepCounter:dashboard.min")}
                    label={tx("stepCounter:dashboard.activeTime")}
                  />
                </View>


                {weekDays.length > 0 && <WeeklyGraph weeklyData={weekDays} onViewMore={handleViewMore} />}


                <StreakCard streak={streakCount} days={weekDays} stacked={contentWidth < 400} />


              </>
            )}
          </View>
        </View>
        <EmployeeAds placement="fitness" />
      </ScrollView>
      <StatusBarShield color={isDark ? steel.top : daylight.top} />


      {/* ── Celebration overlay ── */}
      {celebrationData && (
        <View style={styles.summaryOverlay}>
          <GoalCelebrationScreen
            response={celebrationData}
            onDismiss={handleDismissCelebration}
          />
        </View>
      )}


      {goalReachedData?.overallSummary && (
        <View style={styles.summaryOverlay}>
          <GoalReachedScreen
            overallSummary={goalReachedData.overallSummary}
            currentStreak={goalReachedData.currentStreak ?? 0}
            reward={goalReachedData.reward}
            onContinue={handleContinueFromGoalReached}
            onBack={handleContinueFromGoalReached}
          />
        </View>
      )}


      {summaryData?.planOverview && summaryData?.overallSummary && (
        <View style={styles.summaryOverlay}>
          <TodayGoalCompletedScreen
            planOverview={summaryData.planOverview}
            overallSummary={summaryData.overallSummary}
            currentStreak={summaryData.currentStreak ?? 0}
            reward={summaryData.reward}
            onContinue={handleDismissSummary}
            onBack={handleDismissSummary}
          />
        </View>
      )}
    </View>
  );
};


export default React.memo(Dashboard);


// ─── Styles ───────────────────────────────────────────────────────────────────
const createStyles = (C: Palette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  flexShrink: { flexShrink: 1 },


  // ── Hero ──
  heroHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  hello: { fontSize: 23, fontWeight: "900", color: C.ink },
  date: { fontSize: 14, color: C.muted, marginTop: 3 },
  section: { flexDirection: "row", gap: 10, alignItems: "center", marginVertical: 16 },
  tag: { backgroundColor: C.purple, color: C.onAccent, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, fontSize: 11, fontWeight: "900" },
  sectionTitle: { color: C.ink, fontSize: 14, fontWeight: "900", letterSpacing: 2, textTransform: "uppercase" },
  ringWrap: { alignSelf: "center", alignItems: "center", borderRadius: 26, borderWidth: 1, borderColor: C.border },
  ringInner: {
    position: "absolute",
    borderRadius: 999,

    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  ringSteps: { fontWeight: "500", color: C.ink, fontVariant: ["tabular-nums"], letterSpacing: -1.5, includeFontPadding: false },
  ringLabel: { fontSize: 11, fontWeight: "600", color: C.muted, letterSpacing: 1.4, textTransform: "uppercase" },
  ringGoal: { fontSize: 11, color: C.muted, marginTop: 4 },
  ringPill: {
    marginTop: 8,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: C.chip,
    alignItems: "center",
    maxWidth: "100%",
  },
  ringPillText: { fontSize: 11, fontWeight: "700", color: C.blue, includeFontPadding: false },


  // ── Body ──
  body: { marginTop: 14, alignItems: "center" },
  content: { width: "100%" },
  card: {
    backgroundColor: C.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 16,
    overflow: "hidden",
    ...shadow(C.shadow),
  },


  statRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1,
    minWidth: 0,
    // Icon above the text so values get the full card width on narrow phones.
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 16,
    paddingHorizontal: 14,
    ...shadow(C.shadow),
  },
  statIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  statText: { alignSelf: "stretch", minWidth: 0 },
  statValue: { fontSize: 20, fontWeight: "800", color: C.ink },
  statUnit: { fontSize: 13, color: C.muted, fontWeight: "600" },


  // ── Streak ──
  streakCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, gap: 12 },
  streakStacked: { flexDirection: "column", alignItems: "stretch" },
  streakLeft: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 },
  streakIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.streakBg, alignItems: "center", justifyContent: "center" },
  streakValue: { fontSize: 30, fontWeight: "900", color: C.ink },
  streakUnit: { fontSize: 17, fontWeight: "600", color: C.muted },
  streakMsg: { fontSize: 13, color: C.muted, marginTop: 2 },
  streakDots: { flexDirection: "row", justifyContent: "space-between", gap: 4 },
  streakDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: C.dot,
    alignItems: "center",
    justifyContent: "center",
  },
  streakDotDone: { backgroundColor: C.purple },
  streakDotToday: { backgroundColor: C.dotToday, borderWidth: 1.5, borderColor: C.purple },
  streakDotText: { fontSize: 12, fontWeight: "700", color: C.muted },
  streakDotTextToday: { color: C.purple },


  // ── States ──
  stateBox: { minHeight: 200, alignItems: "center", justifyContent: "center", padding: 24 },
  stateText: { fontSize: 14, color: C.muted, textAlign: "center", marginTop: 10, fontWeight: "500" },
  retryBtn: { marginTop: 14, minHeight: 44, justifyContent: "center", paddingHorizontal: 20, borderRadius: 14, backgroundColor: C.chip },
  retryText: { fontSize: 14, fontWeight: "700", color: C.blue },


  summaryOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000 },
});
