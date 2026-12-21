import React, { useCallback, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SURYA_NAMASKAR_STEPS } from '../constants/wellnessData';
import { useWellnessTheme } from '../constants/wellnessTheme';
import { fs, hitSlop, rs } from '../../../utils/responsive';

const TOTAL_STEPS = SURYA_NAMASKAR_STEPS.length;

/**
 * Step-by-step 12-pose Surya Namaskar (Sun Salutation) section using solid
 * black human silhouette icons inside a clean monochrome Wellness layout.
 */
export function DailyYogaSection() {
  const w = useWellnessTheme();
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>(
    {},
  );

  const completedCount = Object.values(completedSteps).filter(Boolean).length;
  const activeStep =
    activeStepIdx !== null ? SURYA_NAMASKAR_STEPS[activeStepIdx] ?? null : null;

  const markStepDone = useCallback((stepNumber: number) => {
    setCompletedSteps(prev =>
      prev[stepNumber] ? prev : { ...prev, [stepNumber]: true },
    );
  }, []);

  const handleOpenStep = useCallback((idx: number) => {
    setActiveStepIdx(idx);
  }, []);

  const handlePrevStep = useCallback(() => {
    setActiveStepIdx(prev => (prev !== null && prev > 0 ? prev - 1 : prev));
  }, []);

  const handleNextOrFinish = useCallback(() => {
    setActiveStepIdx(prev => {
      if (prev === null) return null;
      const current = SURYA_NAMASKAR_STEPS[prev];
      if (current) {
        markStepDone(current.step);
      }
      if (prev >= TOTAL_STEPS - 1) {
        return null;
      }
      return prev + 1;
    });
  }, [markStepDone]);

  const silhouetteTint = w.isDark ? '#F3F7F4' : '#111827';

  return (
    <View
      style={[
        styles.sectionBand,
        {
          backgroundColor: w.mutedPill,
          borderColor: w.border,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerLeftCol}>
          <View style={styles.headerTitleRow}>
            <View style={[styles.accentDot, { backgroundColor: w.primary }]} />
            <Text style={[styles.sectionTitle, { color: w.text }]}>
              Surya Namaskar · 12 steps
            </Text>
          </View>
          <Text style={[styles.sectionSub, { color: w.textSecondary }]}>
            {completedCount > 0
              ? `${completedCount} of ${TOTAL_STEPS} steps done`
              : 'Step-by-step sun salutation'}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="View all 12 Surya Namaskar steps"
          hitSlop={hitSlop(8)}
          onPress={() => handleOpenStep(0)}
          style={styles.viewAllLink}
        >
          <Text style={[styles.viewAllText, { color: w.text }]}>
            Step-by-step
          </Text>
          <MaterialCommunityIcons
            name="chevron-right"
            size={rs(15)}
            color={w.text}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carouselContent}
        style={styles.carouselScroll}
      >
        {SURYA_NAMASKAR_STEPS.map((item, idx) => {
          const isDone = !!completedSteps[item.step];
          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel={`Step ${item.step}: ${item.name}, ${item.englishName}`}
              onPress={() => handleOpenStep(idx)}
              style={styles.stepItem}
            >
              <View style={styles.stepMetaRow}>
                <View
                  style={[
                    styles.stepNumBadge,
                    isDone
                      ? { backgroundColor: w.primary, borderColor: w.primary }
                      : {
                          backgroundColor: w.surface,
                          borderColor: w.cardBorder,
                        },
                  ]}
                >
                  <Text
                    style={[
                      styles.stepNumText,
                      { color: isDone ? w.primaryText : w.text },
                    ]}
                  >
                    {item.step}
                  </Text>
                </View>

                <Text
                  style={[styles.breathMiniText, { color: w.textSecondary }]}
                  numberOfLines={1}
                >
                  {item.breathCue}
                </Text>
              </View>

              <Image
                source={item.image}
                style={[styles.silhouetteIcon, { tintColor: silhouetteTint }]}
                resizeMode="contain"
              />

              <View style={styles.stepFooter}>
                <Text
                  style={[styles.poseName, { color: w.text }]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <Text
                  style={[styles.poseEnglish, { color: w.textSecondary }]}
                  numberOfLines={1}
                >
                  {item.englishName}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Interactive Step-by-Step 12-Pose Surya Namaskar Modal */}
      <Modal
        visible={Boolean(activeStep)}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveStepIdx(null)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setActiveStepIdx(null)}
        >
          <Pressable
            onPress={e => e.stopPropagation()}
            style={[
              styles.sheet,
              { backgroundColor: w.surface, borderColor: w.cardBorder },
            ]}
          >
            {activeStep && activeStepIdx !== null ? (
              <>
                <View style={[styles.handle, { backgroundColor: w.border }]} />

                <View style={styles.sheetHeader}>
                  <View style={styles.sheetTitleCol}>
                    <Text style={[styles.sheetEyebrow, { color: w.textMuted }]}>
                      SURYA NAMASKAR · STEP {activeStep.step} OF {TOTAL_STEPS}
                    </Text>
                    <Text style={[styles.sheetTitle, { color: w.text }]}>
                      {activeStep.name}
                    </Text>
                    <Text
                      style={[styles.sheetMeta, { color: w.textSecondary }]}
                    >
                      {activeStep.englishName} · Breath: {activeStep.breathCue}
                    </Text>
                  </View>

                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Close Surya Namaskar guide"
                    hitSlop={hitSlop(8)}
                    onPress={() => setActiveStepIdx(null)}
                    style={[
                      styles.closeBtn,
                      {
                        backgroundColor: w.mutedPill,
                        borderColor: w.cardBorder,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="close"
                      size={rs(18)}
                      color={w.text}
                    />
                  </TouchableOpacity>
                </View>

                {/* 1–12 Step Jumper Pills */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.stepPillRow}
                >
                  {SURYA_NAMASKAR_STEPS.map((s, sIdx) => {
                    const isCurrent = sIdx === activeStepIdx;
                    const isStepDone = !!completedSteps[s.step];
                    return (
                      <TouchableOpacity
                        key={s.id}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel={`Jump to step ${s.step}`}
                        onPress={() => setActiveStepIdx(sIdx)}
                        style={[
                          styles.stepPill,
                          isCurrent
                            ? {
                                backgroundColor: w.neutralControl,
                                borderColor: w.neutralControl,
                              }
                            : isStepDone
                            ? {
                                backgroundColor: w.sectionTagBg,
                                borderColor: w.primary,
                              }
                            : {
                                backgroundColor: w.mutedPill,
                                borderColor: w.cardBorder,
                              },
                        ]}
                      >
                        <Text
                          style={[
                            styles.stepPillText,
                            {
                              color: isCurrent
                                ? w.neutralControlText
                                : isStepDone
                                ? w.sectionTagText
                                : w.textSecondary,
                            },
                          ]}
                        >
                          {s.step}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.modalScrollContent}
                >
                  <View
                    style={[
                      styles.modalSilhouetteStage,
                      {
                        backgroundColor: w.sectionBand,
                        borderColor: w.sectionBandBorder,
                      },
                    ]}
                  >
                    <Image
                      source={activeStep.image}
                      style={[
                        styles.modalSilhouetteIcon,
                        { tintColor: silhouetteTint },
                      ]}
                      resizeMode="contain"
                    />
                  </View>

                  <Text
                    style={[styles.instructionText, { color: w.textSecondary }]}
                  >
                    {activeStep.instruction}
                  </Text>
                </ScrollView>

                <View style={styles.modalFooterRow}>
                  <TouchableOpacity
                    activeOpacity={0.82}
                    disabled={activeStepIdx === 0}
                    accessibilityRole="button"
                    accessibilityLabel="Previous step"
                    onPress={handlePrevStep}
                    style={[
                      styles.prevBtn,
                      activeStepIdx === 0 && styles.prevBtnDisabled,
                      {
                        backgroundColor: w.mutedPill,
                        borderColor: w.cardBorder,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="chevron-left"
                      size={rs(16)}
                      color={w.text}
                    />
                    <Text style={[styles.prevBtnText, { color: w.text }]}>
                      Prev
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.88}
                    accessibilityRole="button"
                    accessibilityLabel={
                      activeStepIdx >= TOTAL_STEPS - 1
                        ? 'Finish Surya Namaskar'
                        : 'Next step'
                    }
                    onPress={handleNextOrFinish}
                    style={[styles.nextBtn, { backgroundColor: w.primary }]}
                  >
                    <Text
                      style={[styles.nextBtnText, { color: w.primaryText }]}
                    >
                      {activeStepIdx >= TOTAL_STEPS - 1
                        ? 'Finish · Done'
                        : 'Next step'}
                    </Text>
                    <MaterialCommunityIcons
                      name={
                        activeStepIdx >= TOTAL_STEPS - 1
                          ? 'check'
                          : 'chevron-right'
                      }
                      size={rs(16)}
                      color={w.primaryText}
                    />
                  </TouchableOpacity>
                </View>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionBand: {
    marginHorizontal: -rs(18),
    paddingHorizontal: rs(18),
    paddingTop: rs(14),
    paddingBottom: rs(16),
    marginTop: rs(20),
    marginBottom: rs(24),
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rs(12),
    gap: rs(8),
  },
  headerLeftCol: {
    flex: 1,
    gap: rs(2),
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(7),
  },
  accentDot: {
    width: rs(6),
    height: rs(14),
    borderRadius: rs(3),
  },
  sectionTitle: {
    fontSize: fs(15.5),
    fontWeight: '700',
  },
  sectionSub: {
    fontSize: fs(11.5),
    fontWeight: '500',
    paddingLeft: rs(13),
  },
  viewAllLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(1),
  },
  viewAllText: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  carouselScroll: {
    marginHorizontal: -rs(18),
  },
  carouselContent: {
    paddingHorizontal: rs(18),
    gap: rs(14),
  },
  stepItem: {
    width: rs(96),
    alignItems: 'center',
    gap: rs(6),
    paddingVertical: rs(2),
  },
  stepMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(5),
  },
  stepNumBadge: {
    minWidth: rs(19),
    height: rs(19),
    borderRadius: rs(9.5),
    borderWidth: 1,
    paddingHorizontal: rs(4),
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontSize: fs(9.5),
    fontWeight: '700',
  },
  breathMiniText: {
    fontSize: fs(9.5),
    fontWeight: '600',
    flexShrink: 1,
  },
  silhouetteIcon: {
    width: rs(64),
    height: rs(64),
  },
  stepFooter: {
    alignItems: 'center',
    gap: rs(1),
    width: '100%',
  },
  poseName: {
    fontSize: fs(11.5),
    fontWeight: '700',
    textAlign: 'center',
  },
  poseEnglish: {
    fontSize: fs(10),
    fontWeight: '500',
    textAlign: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 20, 16, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: rs(24),
    borderTopRightRadius: rs(24),
    borderTopWidth: 1,
    paddingHorizontal: rs(18),
    paddingTop: rs(10),
    paddingBottom: rs(24),
    gap: rs(12),
  },
  handle: {
    width: rs(38),
    height: rs(4),
    borderRadius: rs(2),
    alignSelf: 'center',
    marginBottom: rs(2),
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: rs(10),
  },
  sheetTitleCol: {
    flex: 1,
    gap: rs(2),
  },
  sheetEyebrow: {
    fontSize: fs(10),
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  sheetTitle: {
    fontSize: fs(17),
    fontWeight: '700',
  },
  sheetMeta: {
    fontSize: fs(12),
    fontWeight: '500',
  },
  closeBtn: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPillRow: {
    gap: rs(6),
    paddingVertical: rs(2),
  },
  stepPill: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(14),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPillText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  modalScrollContent: {
    gap: rs(12),
    paddingBottom: rs(4),
  },
  modalSilhouetteStage: {
    height: rs(156),
    borderRadius: rs(18),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: rs(12),
  },
  modalSilhouetteIcon: {
    width: rs(132),
    height: rs(132),
  },
  instructionText: {
    fontSize: fs(13),
    lineHeight: rs(19),
    fontWeight: '500',
  },
  modalFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
  },
  prevBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: rs(14),
    borderWidth: 1,
    paddingHorizontal: rs(16),
    paddingVertical: rs(12),
    gap: rs(4),
  },
  prevBtnDisabled: {
    opacity: 0.45,
  },
  prevBtnText: {
    fontSize: fs(13),
    fontWeight: '600',
  },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: rs(14),
    paddingVertical: rs(12),
    gap: rs(5),
  },
  nextBtnText: {
    fontSize: fs(13.5),
    fontWeight: '700',
  },
});
