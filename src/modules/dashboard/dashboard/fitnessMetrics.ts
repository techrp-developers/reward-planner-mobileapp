import type {
  DashboardResponse,
  TodaySummaryResponse,
} from '../../step_counter/api/DashboardAPI';

export const DEFAULT_GOAL_STEPS = 5000;

export type DashboardFitnessInput = {
  liveSteps?: number | null;
  todaySummary?: Partial<TodaySummaryResponse> | null;
  dashboardOverview?: Partial<DashboardResponse> | null;
  userInfoGoalSteps?: number | null;
  userInfoSteps?: number | null;
};

export type DashboardFitnessMetrics = {
  currentSteps: number;
  targetSteps: number;
  progressPercent: number;
  calories: number;
  goalCalories: number;
  activeMinutes: number;
  goalActiveMinutes: number;
};

function toPositiveInt(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

/**
 * Resolves live Dashboard step metrics consistently across Health Connect
 * (useStepTracker) and backend fitness summaries (/v1/dashboard/today-summary
 * and /v1/dashboard/), matching StepTrackerContext's sync calculations.
 */
export function computeDashboardFitnessMetrics(
  input: DashboardFitnessInput,
): DashboardFitnessMetrics {
  const hcSteps = toPositiveInt(input.liveSteps);
  const summarySteps = toPositiveInt(input.todaySummary?.steps);
  const overviewSteps = toPositiveInt(input.dashboardOverview?.today_steps);
  const userSteps = toPositiveInt(input.userInfoSteps);

  const serverSteps = summarySteps || overviewSteps || userSteps;
  const currentSteps = hcSteps > 0 ? Math.max(hcSteps, serverSteps) : serverSteps;

  const targetSteps =
    toPositiveInt(input.todaySummary?.goal_steps) ||
    toPositiveInt(input.dashboardOverview?.goal_steps) ||
    toPositiveInt(input.userInfoGoalSteps) ||
    DEFAULT_GOAL_STEPS;

  const serverMatchesSteps =
    summarySteps > 0 &&
    currentSteps === summarySteps &&
    input.todaySummary != null;

  const serverProgress = Number(input.todaySummary?.progress_percent);
  const progressPercent =
    serverMatchesSteps && Number.isFinite(serverProgress) && serverProgress > 0
      ? Math.min(100, Math.max(0, Math.round(serverProgress)))
      : Math.min(100, Math.max(0, Math.round((currentSteps / targetSteps) * 100)));

  const serverCalories = toPositiveInt(input.todaySummary?.calories);
  const calories =
    serverMatchesSteps && serverCalories > 0
      ? serverCalories
      : Math.round(currentSteps * 0.04);

  const goalCalories = Math.max(100, Math.round(targetSteps * 0.04));

  const serverActiveMinutes = toPositiveInt(input.todaySummary?.active_minutes);
  const activeMinutes =
    serverMatchesSteps && serverActiveMinutes > 0
      ? serverActiveMinutes
      : currentSteps > 0
        ? Math.max(1, Math.floor(currentSteps / 1000))
        : 0;

  const goalActiveMinutes = Math.max(1, Math.round(targetSteps / 1000));

  return {
    currentSteps,
    targetSteps,
    progressPercent,
    calories,
    goalCalories,
    activeMinutes,
    goalActiveMinutes,
  };
}
