import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { WellnessBooking } from '../constants/wellnessData';
import { useWellnessTheme } from '../constants/wellnessTheme';
import { fs, hitSlop, rs } from '../../../utils/responsive';

export type CalendarViewMode = 'month' | 'week';

export interface CalendarDayCell {
  isoDate: string;
  dayNum: number;
  inCurrentMonth: boolean;
  isWeekend: boolean;
  isToday: boolean;
  isPast: boolean;
}

interface DaySessionSummary {
  upcomingCount: number;
  completedCount: number;
  cancelledCount: number;
}

const WEEKDAY_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
const FULL_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalIsoDate(isoDate: string): Date | null {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  const parsed = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

export function formatMonthYearHeader(date: Date): string {
  return `${FULL_MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function buildCalendarWeeks(
  anchorDate: Date,
  viewMode: CalendarViewMode,
  referenceToday: Date = new Date(),
): CalendarDayCell[][] {
  const todayNoon = new Date(
    referenceToday.getFullYear(),
    referenceToday.getMonth(),
    referenceToday.getDate(),
    12,
    0,
    0,
    0,
  );
  const todayIso = toLocalIsoDate(todayNoon);
  const anchorMonth = anchorDate.getMonth();
  const anchorYear = anchorDate.getFullYear();

  const makeCell = (date: Date): CalendarDayCell => {
    const isoDate = toLocalIsoDate(date);
    const dayOfWeek = date.getDay();
    return {
      isoDate,
      dayNum: date.getDate(),
      inCurrentMonth:
        date.getMonth() === anchorMonth && date.getFullYear() === anchorYear,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      isToday: isoDate === todayIso,
      isPast: date.getTime() < todayNoon.getTime(),
    };
  };

  if (viewMode === 'week') {
    const weekdayMondayFirst = (anchorDate.getDay() + 6) % 7;
    const weekStart = new Date(
      anchorDate.getFullYear(),
      anchorDate.getMonth(),
      anchorDate.getDate() - weekdayMondayFirst,
      12,
      0,
      0,
      0,
    );
    const row: CalendarDayCell[] = [];
    for (let i = 0; i < 7; i += 1) {
      row.push(
        makeCell(
          new Date(
            weekStart.getFullYear(),
            weekStart.getMonth(),
            weekStart.getDate() + i,
            12,
            0,
            0,
            0,
          ),
        ),
      );
    }
    return [row];
  }

  const firstOfMonth = new Date(anchorYear, anchorMonth, 1, 12, 0, 0, 0);
  const lastOfMonth = new Date(anchorYear, anchorMonth + 1, 0, 12, 0, 0, 0);
  const leadingDays = (firstOfMonth.getDay() + 6) % 7;
  const trailingDays = 6 - ((lastOfMonth.getDay() + 6) % 7);

  const cells: CalendarDayCell[] = [];
  for (
    let dayOffset = 1 - leadingDays;
    dayOffset <= lastOfMonth.getDate() + trailingDays;
    dayOffset += 1
  ) {
    cells.push(makeCell(new Date(anchorYear, anchorMonth, dayOffset, 12, 0, 0, 0)));
  }

  const weeks: CalendarDayCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

interface SessionsCalendarCardProps {
  bookings: WellnessBooking[];
  selectedDateIso: string | null;
  onSelectDate: (isoDate: string | null) => void;
  referenceToday?: Date;
}

export function SessionsCalendarCard({
  bookings,
  selectedDateIso,
  onSelectDate,
  referenceToday,
}: SessionsCalendarCardProps) {
  const w = useWellnessTheme();
  const today = useMemo(() => {
    const base = referenceToday ?? new Date();
    return new Date(base.getFullYear(), base.getMonth(), base.getDate(), 12, 0, 0, 0);
  }, [referenceToday]);

  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => today);

  const sessionsByIso = useMemo(() => {
    const map = new Map<string, DaySessionSummary>();
    bookings.forEach(item => {
      const current = map.get(item.isoDate) ?? {
        upcomingCount: 0,
        completedCount: 0,
        cancelledCount: 0,
      };
      if (item.status === 'upcoming') {
        current.upcomingCount += 1;
      } else if (item.status === 'completed') {
        current.completedCount += 1;
      } else {
        current.cancelledCount += 1;
      }
      map.set(item.isoDate, current);
    });
    return map;
  }, [bookings]);

  const nextUpcoming = useMemo(
    () =>
      bookings
        .filter(item => item.status === 'upcoming')
        .slice()
        .sort((a, b) => a.isoDate.localeCompare(b.isoDate))[0] ?? null,
    [bookings],
  );

  const totalUpcomingCount = useMemo(
    () => bookings.filter(item => item.status === 'upcoming').length,
    [bookings],
  );

  const weeks = useMemo(
    () => buildCalendarWeeks(anchorDate, viewMode, today),
    [anchorDate, today, viewMode],
  );

  const monthTitle = useMemo(() => formatMonthYearHeader(anchorDate), [anchorDate]);

  const isViewingTodayPeriod = useMemo(() => {
    if (viewMode === 'month') {
      return (
        anchorDate.getFullYear() === today.getFullYear() &&
        anchorDate.getMonth() === today.getMonth()
      );
    }
    const todayIso = toLocalIsoDate(today);
    return weeks[0]?.some(cell => cell.isoDate === todayIso) ?? false;
  }, [anchorDate, today, viewMode, weeks]);

  const handleStep = useCallback(
    (direction: -1 | 1) => {
      setAnchorDate(prev => {
        if (viewMode === 'week') {
          return new Date(
            prev.getFullYear(),
            prev.getMonth(),
            prev.getDate() + direction * 7,
            12,
            0,
            0,
            0,
          );
        }
        return new Date(
          prev.getFullYear(),
          prev.getMonth() + direction,
          1,
          12,
          0,
          0,
          0,
        );
      });
    },
    [viewMode],
  );

  const handleJumpToday = useCallback(() => {
    setAnchorDate(today);
  }, [today]);

  const handleJumpNextSession = useCallback(() => {
    if (!nextUpcoming) return;
    const target = parseLocalIsoDate(nextUpcoming.isoDate);
    if (target) {
      setAnchorDate(target);
    }
    onSelectDate(nextUpcoming.isoDate);
  }, [nextUpcoming, onSelectDate]);

  const handlePressCell = useCallback(
    (cell: CalendarDayCell) => {
      if (selectedDateIso === cell.isoDate) {
        onSelectDate(null);
        return;
      }
      if (!cell.inCurrentMonth) {
        const parsed = parseLocalIsoDate(cell.isoDate);
        if (parsed) {
          setAnchorDate(parsed);
        }
      }
      onSelectDate(cell.isoDate);
    },
    [onSelectDate, selectedDateIso],
  );

  const cardSurface = {
    backgroundColor: w.surface,
    borderColor: w.calendarBorder,
  };
  const pillSurface = {
    backgroundColor: w.surface,
    borderColor: w.border,
  };
  const weekdayDividerStyle = {
    borderBottomColor: w.divider,
  };
  const footerDividerStyle = {
    borderTopColor: w.divider,
  };
  const weekTabStyle =
    viewMode === 'week'
      ? { backgroundColor: w.surface }
      : styles.modeBtnInactive;
  const monthTabStyle =
    viewMode === 'month'
      ? { backgroundColor: w.surface }
      : styles.modeBtnInactive;
  const weekTextStyle = {
    color: viewMode === 'week' ? w.text : w.textSecondary,
  };
  const monthTextStyle = {
    color: viewMode === 'month' ? w.text : w.textSecondary,
  };

  return (
    <View style={[styles.card, cardSurface]}>
      {/* Calendar Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <Text style={[styles.monthTitle, { color: w.text }]}>
            {monthTitle}
          </Text>
          {totalUpcomingCount > 0 ? (
            <View style={[styles.countBadge, pillSurface]}>
              <Text style={[styles.countBadgeText, { color: w.textSecondary }]}>
                {totalUpcomingCount} upcoming
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.controlsRow}>
          <View style={[styles.modeTrack, { backgroundColor: w.mutedPill }]}>
            <TouchableOpacity
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Week calendar view"
              accessibilityState={{ selected: viewMode === 'week' }}
              onPress={() => setViewMode('week')}
              style={[styles.modeBtn, weekTabStyle]}
            >
              <Text style={[styles.modeBtnText, weekTextStyle]}>Week</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Month calendar view"
              accessibilityState={{ selected: viewMode === 'month' }}
              onPress={() => setViewMode('month')}
              style={[styles.modeBtn, monthTabStyle]}
            >
              <Text style={[styles.modeBtnText, monthTextStyle]}>Month</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.arrowGroup}>
            <TouchableOpacity
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={
                viewMode === 'week' ? 'Previous week' : 'Previous month'
              }
              hitSlop={hitSlop(6)}
              onPress={() => handleStep(-1)}
              style={[styles.navIconBtn, pillSurface]}
            >
              <MaterialCommunityIcons
                name="chevron-left"
                size={rs(17)}
                color={w.text}
              />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={
                viewMode === 'week' ? 'Next week' : 'Next month'
              }
              hitSlop={hitSlop(6)}
              onPress={() => handleStep(1)}
              style={[styles.navIconBtn, pillSurface]}
            >
              <MaterialCommunityIcons
                name="chevron-right"
                size={rs(17)}
                color={w.text}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Weekday Column Labels */}
      <View style={[styles.weekdayRow, weekdayDividerStyle]}>
        {WEEKDAY_HEADERS.map((label, idx) => {
          const isWeekendCol = idx >= 5;
          const labelStyle = {
            color: isWeekendCol ? w.textMuted : w.textSecondary,
          };
          return (
            <View key={`${label}-${idx}`} style={styles.weekdayCol}>
              <Text style={[styles.weekdayText, labelStyle]}>{label}</Text>
            </View>
          );
        })}
      </View>

      {/* Date Matrix */}
      <View style={styles.gridWrap}>
        {weeks.map(week => (
          <View key={week[0].isoDate} style={styles.weekRow}>
            {week.map(cell => {
              const summary = sessionsByIso.get(cell.isoDate);
              const upcomingCount = summary?.upcomingCount ?? 0;
              const completedCount = summary?.completedCount ?? 0;
              const isSelected = selectedDateIso === cell.isoDate;

              const cellContainerStyle = isSelected
                ? {
                    backgroundColor: w.neutralControl,
                    borderColor: w.neutralControl,
                  }
                : cell.isToday
                ? {
                    backgroundColor: w.primary,
                    borderColor: w.primary,
                  }
                : styles.dayTileDefault;

              const cellTextStyle = isSelected
                ? { color: w.neutralControlText }
                : cell.isToday
                ? { color: w.primaryText }
                : !cell.inCurrentMonth
                ? { color: w.textMuted, opacity: 0.45 }
                : cell.isWeekend
                ? { color: w.textMuted }
                : cell.isPast && upcomingCount === 0
                ? { color: w.textMuted }
                : { color: w.text };

              const dotCount = Math.min(3, upcomingCount);
              const upcomingDotStyle = {
                backgroundColor: isSelected
                  ? w.neutralControlText
                  : cell.isToday
                  ? w.primaryText
                  : w.neutralControl,
              };
              const completedDotStyle = {
                borderColor: isSelected
                  ? w.neutralControlText
                  : cell.isToday
                  ? w.primaryText
                  : w.textMuted,
              };

              return (
                <TouchableOpacity
                  key={cell.isoDate}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${cell.isoDate}`}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => handlePressCell(cell)}
                  style={styles.dayCol}
                >
                  <View style={[styles.dayTile, cellContainerStyle]}>
                    <Text
                      style={[
                        styles.dayNum,
                        (isSelected || cell.isToday || upcomingCount > 0) &&
                          styles.dayNumStrong,
                        cellTextStyle,
                      ]}
                    >
                      {cell.dayNum}
                    </Text>

                    <View style={styles.dotsRow}>
                      {Array.from({ length: dotCount }).map((_, dotIdx) => (
                        <View
                          key={`u-${dotIdx}`}
                          style={[styles.upcomingDot, upcomingDotStyle]}
                        />
                      ))}
                      {upcomingCount === 0 && completedCount > 0 ? (
                        <View style={[styles.completedDot, completedDotStyle]} />
                      ) : null}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

      {/* Legend & Quick Actions Footer */}
      <View style={[styles.footerRow, footerDividerStyle]}>
        <View style={styles.legendGroup}>
          <View style={styles.legendItem}>
            <View
              style={[styles.upcomingDot, { backgroundColor: w.neutralControl }]}
            />
            <Text style={[styles.legendText, { color: w.textSecondary }]}>
              Upcoming
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[styles.completedDot, { borderColor: w.textMuted }]}
            />
            <Text style={[styles.legendText, { color: w.textSecondary }]}>
              Completed
            </Text>
          </View>
        </View>

        <View style={styles.footerActions}>
          {nextUpcoming && selectedDateIso !== nextUpcoming.isoDate ? (
            <TouchableOpacity
              activeOpacity={0.82}
              accessibilityRole="button"
              onPress={handleJumpNextSession}
              style={[styles.utilityChip, pillSurface]}
            >
              <Text style={[styles.utilityChipText, { color: w.text }]}>
                Next: {nextUpcoming.dayShort}
              </Text>
            </TouchableOpacity>
          ) : null}

          {selectedDateIso !== null ? (
            <TouchableOpacity
              activeOpacity={0.82}
              accessibilityRole="button"
              onPress={() => onSelectDate(null)}
              style={[styles.utilityChip, pillSurface]}
            >
              <Text style={[styles.utilityChipText, { color: w.text }]}>
                Show all
              </Text>
            </TouchableOpacity>
          ) : !isViewingTodayPeriod ? (
            <TouchableOpacity
              activeOpacity={0.82}
              accessibilityRole="button"
              onPress={handleJumpToday}
              style={[styles.utilityChip, pillSurface]}
            >
              <Text style={[styles.utilityChipText, { color: w.text }]}>
                Today
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: rs(20),
    borderWidth: 1.5,
    paddingHorizontal: rs(14),
    paddingTop: rs(14),
    paddingBottom: rs(12),
    marginBottom: rs(16),
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rs(12),
    gap: rs(8),
  },
  titleBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: rs(6),
  },
  monthTitle: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  countBadge: {
    borderRadius: rs(10),
    borderWidth: 1,
    paddingHorizontal: rs(7),
    paddingVertical: rs(2),
  },
  countBadgeText: {
    fontSize: fs(10.5),
    fontWeight: '600',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
  },
  modeTrack: {
    flexDirection: 'row',
    borderRadius: rs(10),
    padding: rs(2.5),
  },
  modeBtn: {
    paddingHorizontal: rs(9),
    paddingVertical: rs(4),
    borderRadius: rs(8),
  },
  modeBtnInactive: {
    backgroundColor: 'transparent',
  },
  modeBtnText: {
    fontSize: fs(11),
    fontWeight: '600',
  },
  arrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(4),
  },
  navIconBtn: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(9),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayRow: {
    flexDirection: 'row',
    paddingBottom: rs(6),
    marginBottom: rs(6),
    borderBottomWidth: 1,
  },
  weekdayCol: {
    flex: 1,
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: fs(11),
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  gridWrap: {
    gap: rs(4),
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: rs(1),
  },
  dayTile: {
    width: rs(38),
    height: rs(40),
    borderRadius: rs(12),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(2),
  },
  dayTileDefault: {
    borderColor: 'transparent',
  },
  dayNum: {
    fontSize: fs(13),
    fontWeight: '500',
    lineHeight: rs(16),
  },
  dayNumStrong: {
    fontWeight: '700',
  },
  dotsRow: {
    height: rs(6),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(2.5),
  },
  upcomingDot: {
    width: rs(4.5),
    height: rs(4.5),
    borderRadius: rs(2.5),
  },
  completedDot: {
    width: rs(5),
    height: rs(5),
    borderRadius: rs(2.5),
    borderWidth: 1.3,
  },
  footerRow: {
    marginTop: rs(10),
    paddingTop: rs(10),
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  legendGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
  },
  legendText: {
    fontSize: fs(11),
    fontWeight: '500',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
  },
  utilityChip: {
    borderRadius: rs(10),
    borderWidth: 1,
    paddingHorizontal: rs(9),
    paddingVertical: rs(4),
  },
  utilityChipText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
});
