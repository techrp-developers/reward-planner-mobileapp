import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useWellnessTheme } from '../constants/wellnessTheme';
import type { Counsellor, WellnessBooking } from '../constants/wellnessData';
import { CounsellorAvatar } from './CounsellorAvatar';
import { formatModeLabel } from '../utils/wellnessFormat';
import { fs, rs } from '../../../utils/responsive';

export function CounsellorPickerModal({
  visible,
  counsellors,
  selectedId,
  onSelect,
  onClose,
}: {
  visible: boolean;
  counsellors: Counsellor[];
  selectedId: string;
  onSelect: (counsellor: Counsellor) => void;
  onClose: () => void;
}) {
  const w = useWellnessTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={e => e.stopPropagation()}
          style={[styles.sheet, { backgroundColor: w.surface, borderColor: w.border }]}
        >
          <View style={[styles.handle, { backgroundColor: w.border }]} />
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: w.text }]}>
              Choose a counsellor
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialCommunityIcons name="close" size={rs(22)} color={w.textSecondary} />
            </TouchableOpacity>
          </View>
          <Text style={[styles.sheetSubtitle, { color: w.textSecondary }]}>
            All Pratyaya Wellbeing counsellors are verified & confidential.
          </Text>

          <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={false}>
            {counsellors.map(item => {
              const isSelected = item.id === selectedId;
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.85}
                  onPress={() => {
                    onSelect(item);
                    onClose();
                  }}
                  style={[
                    styles.counsellorOption,
                    isSelected && styles.counsellorOptionSelected,
                    {
                      backgroundColor: isSelected ? w.accentSand : w.surfaceElevated,
                      borderColor: isSelected ? w.borderStrong : w.border,
                    },
                  ]}
                >
                  <CounsellorAvatar initials={item.initials} size={rs(50)} verified />
                  <View style={styles.counsellorInfo}>
                    <Text style={[styles.counsellorName, { color: w.text }]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.counsellorMeta, { color: w.textSecondary }]}>
                      {item.qualification} · {item.experienceYears} yrs experience
                    </Text>
                    <Text style={[styles.counsellorMeta, { color: w.textSecondary }]}>
                      Languages: {item.languages.join(', ')}
                    </Text>
                  </View>
                  {isSelected ? (
                    <MaterialCommunityIcons
                      name="check-circle"
                      size={rs(22)}
                      color={w.neutralControl}
                    />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function CalendarAddedModal({
  visible,
  booking,
  onClose,
}: {
  visible: boolean;
  booking: WellnessBooking | null;
  onClose: () => void;
}) {
  const w = useWellnessTheme();
  if (!booking) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdropCenter} onPress={onClose}>
        <Pressable
          onPress={e => e.stopPropagation()}
          style={[styles.dialog, { backgroundColor: w.surface, borderColor: w.border }]}
        >
          <View
            style={[
              styles.dialogIconCircle,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <MaterialCommunityIcons name="calendar-check" size={rs(26)} color={w.text} />
          </View>
          <Text style={[styles.dialogTitle, { color: w.text }]}>
            Added to your calendar
          </Text>
          <Text style={[styles.dialogBody, { color: w.textSecondary }]}>
            {booking.serviceTitle} with {booking.counsellorName} on {booking.dateLabel} at{' '}
            {booking.timeSlot} ({formatModeLabel(booking.mode)}).
          </Text>
          <View
            style={[
              styles.reminderBox,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <MaterialCommunityIcons name="bell-ring-outline" size={rs(16)} color={w.text} />
            <Text style={[styles.reminderText, { color: w.text }]}>
              Private calendar entry · 15 min reminder set
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onClose}
            style={[styles.dialogBtn, { backgroundColor: w.primary }]}
          >
            <Text style={[styles.dialogBtnText, { color: w.primaryText }]}>Done</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function JoinVideoModal({
  visible,
  booking,
  onClose,
}: {
  visible: boolean;
  booking: WellnessBooking | null;
  onClose: () => void;
}) {
  const w = useWellnessTheme();
  if (!booking) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdropCenter} onPress={onClose}>
        <Pressable
          onPress={e => e.stopPropagation()}
          style={[styles.dialog, { backgroundColor: w.surface, borderColor: w.border }]}
        >
          <View
            style={[
              styles.dialogIconCircle,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <MaterialCommunityIcons name="video-outline" size={rs(26)} color={w.text} />
          </View>
          <Text style={[styles.dialogTitle, { color: w.text }]}>
            Video link opens 10 min before
          </Text>
          <Text style={[styles.dialogBody, { color: w.textSecondary }]}>
            Pratyaya Wellbeing will activate your private encrypted video room for{' '}
            {booking.dateLabel} at {booking.timeSlot} 10 minutes prior to the session.
          </Text>
          <View
            style={[
              styles.reminderBox,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <MaterialCommunityIcons name="shield-lock-outline" size={rs(16)} color={w.text} />
            <Text style={[styles.reminderText, { color: w.text }]}>
              End-to-end private · Never visible to your employer
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onClose}
            style={[styles.dialogBtn, { backgroundColor: w.primary }]}
          >
            <Text style={[styles.dialogBtnText, { color: w.primaryText }]}>Got it</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const COMPLAINT_CATEGORIES = [
  'Session experience',
  'Video or audio issue',
  'Refund or billing',
  'Confidentiality concern',
];

export function ComplaintModal({
  visible,
  bookings,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  bookings: WellnessBooking[];
  onSubmit: (payload: {
    bookingId?: string;
    category: string;
    details: string;
  }) => { id: string } | Promise<{ id: string }>;
  onClose: () => void;
}) {
  const w = useWellnessTheme();
  const [selectedCategory, setSelectedCategory] = useState(COMPLAINT_CATEGORIES[0]);
  const [selectedBookingId, setSelectedBookingId] = useState<string | undefined>(
    bookings[0]?.id,
  );
  const [details, setDetails] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    setSubmittedId(null);
    setDetails('');
    setErrorText('');
    setSubmitting(false);
    onClose();
  };

  const handleSend = async () => {
    if (submitting) return;
    if (details.trim().length < 8) {
      setErrorText('Please share a brief description (at least 8 characters).');
      return;
    }
    setSubmitting(true);
    setErrorText('');
    try {
      const created = await onSubmit({
        bookingId: selectedBookingId,
        category: selectedCategory,
        details,
      });
      setSubmittedId(created.id);
    } catch (error: any) {
      setErrorText(error?.message || 'Unable to submit complaint right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={handleClose}>
          <Pressable
            onPress={e => e.stopPropagation()}
            style={[styles.sheet, { backgroundColor: w.surface, borderColor: w.border }]}
          >
            <View style={[styles.handle, { backgroundColor: w.border }]} />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: w.text }]}>
                Raise a complaint
              </Text>
              <TouchableOpacity onPress={handleClose}>
                <MaterialCommunityIcons name="close" size={rs(22)} color={w.textSecondary} />
              </TouchableOpacity>
            </View>

            {submittedId ? (
              <View style={styles.submittedWrap}>
                <View
                  style={[
                    styles.dialogIconCircle,
                    { backgroundColor: w.surface, borderColor: w.border },
                  ]}
                >
                  <MaterialCommunityIcons name="check" size={rs(26)} color={w.text} />
                </View>
                <Text style={[styles.dialogTitle, { color: w.text }]}>
                  Complaint logged ({submittedId})
                </Text>
                <Text style={[styles.dialogBody, { color: w.textSecondary }]}>
                  Pratyaya Wellbeing’s confidential grievance desk will respond within 24 hours.
                  Your employer never sees individual complaints.
                </Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleClose}
                  style={[styles.dialogBtn, styles.fullWidth, { backgroundColor: w.primary }]}
                >
                  <Text style={[styles.dialogBtnText, { color: w.primaryText }]}>Close</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.fieldLabel, { color: w.text }]}>Topic</Text>
                <View style={styles.chipsWrap}>
                  {COMPLAINT_CATEGORIES.map(cat => {
                    const active = selectedCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        onPress={() => setSelectedCategory(cat)}
                        style={[
                          styles.topicChip,
                          {
                            backgroundColor: active ? w.neutralControl : w.surfaceElevated,
                            borderColor: active ? w.neutralControl : w.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.topicChipText,
                            { color: active ? w.neutralControlText : w.text },
                          ]}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {bookings.length > 0 ? (
                  <>
                    <Text style={[styles.fieldLabel, { color: w.text, marginTop: rs(12) }]}>
                      Related session
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bookingRow}>
                      {bookings.slice(0, 4).map(b => {
                        const active = selectedBookingId === b.id;
                        return (
                          <TouchableOpacity
                            key={b.id}
                            onPress={() => setSelectedBookingId(b.id)}
                            style={[
                              styles.bookingPill,
                              {
                                backgroundColor: active ? w.accentSand : w.surfaceElevated,
                                borderColor: active ? w.borderStrong : w.border,
                              },
                            ]}
                          >
                            <Text style={[styles.bookingPillId, { color: w.text }]}>
                              {b.id}
                            </Text>
                            <Text style={[styles.bookingPillSub, { color: w.textSecondary }]}>
                              {b.shortTitle} · {b.dateLabel}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </>
                ) : null}

                <Text style={[styles.fieldLabel, { color: w.text, marginTop: rs(12) }]}>
                  What happened?
                </Text>
                <TextInput
                  multiline
                  value={details}
                  onChangeText={t => {
                    setDetails(t);
                    if (errorText) setErrorText('');
                  }}
                  placeholder="Share details confidentially..."
                  placeholderTextColor={w.textMuted}
                  style={[
                    styles.textArea,
                    {
                      backgroundColor: w.surfaceElevated,
                      borderColor: errorText ? w.danger : w.border,
                      color: w.text,
                    },
                  ]}
                />
                {errorText ? (
                  <Text style={[styles.errorText, { color: w.danger }]}>{errorText}</Text>
                ) : null}

                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={submitting}
                  onPress={handleSend}
                  style={[
                    styles.submitBtn,
                    submitting && { opacity: 0.7 },
                    { backgroundColor: w.primary },
                  ]}
                >
                  <Text style={[styles.submitBtnText, { color: w.primaryText }]}>
                    {submitting ? 'Submitting...' : 'Submit confidentially'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const ENQUIRY_TOPICS = [
  'General guidance',
  'CareForHER package',
  'Online or Pune centre',
  'Points or billing',
  'Team / group sessions',
] as const;

const OTHER_TOPIC_LABEL = 'Write your own';

export function EnquiryModal({
  visible,
  employeeName,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  employeeName?: string;
  onSubmit: (payload: {
    fullName: string;
    phone: string;
    email: string;
    location?: string;
    topic: string;
  }) => { id: string } | Promise<{ id: string }>;
  onClose: () => void;
}) {
  const w = useWellnessTheme();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>(ENQUIRY_TOPICS[0]);
  const [customTopic, setCustomTopic] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState<string>('');
  const [errorText, setErrorText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    setSubmittedId(null);
    setSubmittedName('');
    setFullName('');
    setPhone('');
    setEmail('');
    setLocation('');
    setSelectedTopic(ENQUIRY_TOPICS[0]);
    setCustomTopic('');
    setErrorText('');
    setSubmitting(false);
    onClose();
  };

  const handleSelectSuggestedTopic = (topic: string) => {
    setSelectedTopic(topic);
    if (topic !== OTHER_TOPIC_LABEL) {
      setCustomTopic('');
    }
    if (errorText) setErrorText('');
  };

  const handleCustomTopicChange = (value: string) => {
    setCustomTopic(value);
    if (value.trim().length > 0) {
      setSelectedTopic(OTHER_TOPIC_LABEL);
    }
    if (errorText) setErrorText('');
  };

  const handleSend = async () => {
    if (submitting) return;
    const cleanName = fullName.trim();
    const digits = phone.replace(/\D/g, '');
    const cleanEmail = email.trim();
    const resolvedTopic =
      selectedTopic === OTHER_TOPIC_LABEL
        ? customTopic.trim()
        : customTopic.trim() || selectedTopic;

    if (cleanName.length < 2) {
      setErrorText('Please enter your full name.');
      return;
    }
    if (digits.length < 10) {
      setErrorText('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorText('Please enter a valid email address.');
      return;
    }
    if (resolvedTopic.length < 2) {
      setErrorText('Please select or write your topic.');
      return;
    }

    setSubmitting(true);
    setErrorText('');
    try {
      const created = await onSubmit({
        fullName: cleanName,
        phone: phone.trim(),
        email: cleanEmail,
        location: location.trim() || undefined,
        topic: resolvedTopic,
      });
      setSubmittedName(cleanName.split(/\s+/)[0] || employeeName || '');
      setSubmittedId(created.id);
    } catch (error: any) {
      setErrorText(error?.message || 'Unable to submit enquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = {
    backgroundColor: w.surfaceElevated,
    borderColor: w.border,
    color: w.text,
  };
  const allTopicChips = [...ENQUIRY_TOPICS, OTHER_TOPIC_LABEL];
  const displayFirstName = submittedName || employeeName || '';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={handleClose}>
          <Pressable
            onPress={e => e.stopPropagation()}
            style={[
              styles.sheet,
              styles.enquirySheet,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <View style={[styles.handle, { backgroundColor: w.border }]} />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: w.text }]}>
                Submit an enquiry
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close enquiry form"
                onPress={handleClose}
              >
                <MaterialCommunityIcons name="close" size={rs(22)} color={w.textSecondary} />
              </TouchableOpacity>
            </View>

            {submittedId ? (
              <View style={styles.submittedWrap}>
                <View
                  style={[
                    styles.dialogIconCircle,
                    { backgroundColor: w.surface, borderColor: w.border },
                  ]}
                >
                  <MaterialCommunityIcons name="check" size={rs(26)} color={w.text} />
                </View>
                <Text style={[styles.dialogTitle, { color: w.text }]}>
                  Enquiry sent ({submittedId})
                </Text>
                <Text style={[styles.dialogBody, { color: w.textSecondary }]}>
                  {displayFirstName ? `${displayFirstName}, our` : 'Our'} care team will reach out
                  privately within 24 hours. Your employer never sees your enquiry.
                </Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleClose}
                  style={[styles.dialogBtn, styles.fullWidth, { backgroundColor: w.primary }]}
                >
                  <Text style={[styles.dialogBtnText, { color: w.primaryText }]}>Done</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.sheetSubtitle, { color: w.textSecondary }]}>
                  Share your details and topic below — we’ll get back confidentially.
                </Text>

                <Text style={[styles.fieldLabel, { color: w.text }]}>Full name</Text>
                <TextInput
                  value={fullName}
                  onChangeText={t => {
                    setFullName(t);
                    if (errorText) setErrorText('');
                  }}
                  autoCapitalize="words"
                  placeholder="Enter your full name"
                  placeholderTextColor={w.textMuted}
                  style={[styles.formInput, inputStyle]}
                />

                <Text style={[styles.fieldLabel, { color: w.text, marginTop: rs(12) }]}>
                  Phone number
                </Text>
                <TextInput
                  value={phone}
                  onChangeText={t => {
                    setPhone(t);
                    if (errorText) setErrorText('');
                  }}
                  keyboardType="phone-pad"
                  placeholder="Enter 10-digit mobile number"
                  placeholderTextColor={w.textMuted}
                  style={[styles.formInput, inputStyle]}
                />

                <Text style={[styles.fieldLabel, { color: w.text, marginTop: rs(12) }]}>
                  Email
                </Text>
                <TextInput
                  value={email}
                  onChangeText={t => {
                    setEmail(t);
                    if (errorText) setErrorText('');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="Enter email address"
                  placeholderTextColor={w.textMuted}
                  style={[styles.formInput, inputStyle]}
                />

                <Text style={[styles.fieldLabel, { color: w.text, marginTop: rs(12) }]}>
                  Location <Text style={[styles.optionalTag, { color: w.textMuted }]}>(optional)</Text>
                </Text>
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="City or work location (optional)"
                  placeholderTextColor={w.textMuted}
                  style={[styles.formInput, inputStyle]}
                />

                <Text style={[styles.fieldLabel, { color: w.text, marginTop: rs(14) }]}>
                  Topic
                </Text>
                <View style={styles.chipsWrap}>
                  {allTopicChips.map(topic => {
                    const active = selectedTopic === topic;
                    const chipBoxStyle = active
                      ? { backgroundColor: w.neutralControl, borderColor: w.neutralControl }
                      : { backgroundColor: w.surfaceElevated, borderColor: w.border };
                    const chipTxtStyle = {
                      color: active ? w.neutralControlText : w.text,
                    };
                    return (
                      <TouchableOpacity
                        key={topic}
                        onPress={() => handleSelectSuggestedTopic(topic)}
                        style={[styles.topicChip, chipBoxStyle]}
                      >
                        <Text style={[styles.topicChipText, chipTxtStyle]}>
                          {topic}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TextInput
                  value={customTopic}
                  onChangeText={handleCustomTopicChange}
                  placeholder="Or write your topic here"
                  placeholderTextColor={w.textMuted}
                  style={[styles.formInput, styles.customTopicInput, inputStyle]}
                />

                {errorText ? (
                  <Text style={[styles.errorText, { color: w.danger }]}>{errorText}</Text>
                ) : null}

                <View
                  style={[
                    styles.enquiryPrivacyRow,
                    { backgroundColor: w.surface, borderColor: w.border },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="shield-lock-outline"
                    size={rs(15)}
                    color={w.text}
                  />
                  <Text style={[styles.enquiryPrivacyText, { color: w.textSecondary }]}>
                    100% private · Never shared with your employer
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={submitting}
                  onPress={handleSend}
                  style={[
                    styles.submitBtn,
                    submitting && { opacity: 0.7 },
                    { backgroundColor: w.primary },
                  ]}
                >
                  <Text style={[styles.submitBtnText, { color: w.primaryText }]}>
                    {submitting ? 'Sending...' : 'Submit enquiry'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 28, 0.48)',
    justifyContent: 'flex-end',
  },
  backdropCenter: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 28, 0.48)',
    justifyContent: 'center',
    paddingHorizontal: rs(24),
  },
  sheet: {
    borderTopLeftRadius: rs(24),
    borderTopRightRadius: rs(24),
    borderTopWidth: 1,
    paddingHorizontal: rs(20),
    paddingTop: rs(10),
    paddingBottom: rs(28),
    maxHeight: '80%',
  },
  enquirySheet: {
    maxHeight: '88%',
  },
  handle: {
    width: rs(38),
    height: rs(4),
    borderRadius: rs(2),
    alignSelf: 'center',
    marginBottom: rs(14),
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rs(4),
  },
  sheetTitle: {
    fontSize: fs(18),
    fontWeight: '700',
  },
  sheetSubtitle: {
    fontSize: fs(13),
    marginBottom: rs(14),
  },
  listScroll: {
    maxHeight: rs(340),
  },
  counsellorOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
    padding: rs(14),
    borderRadius: rs(16),
    borderWidth: 1,
    marginBottom: rs(10),
  },
  counsellorOptionSelected: {
    borderWidth: 1.5,
  },
  fullWidth: {
    width: '100%',
  },
  counsellorInfo: {
    flex: 1,
    gap: rs(2),
  },
  counsellorName: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  counsellorMeta: {
    fontSize: fs(12.5),
    lineHeight: rs(17),
  },
  dialog: {
    borderRadius: rs(22),
    borderWidth: 1,
    padding: rs(22),
    alignItems: 'center',
  },
  dialogIconCircle: {
    width: rs(54),
    height: rs(54),
    borderRadius: rs(27),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rs(14),
  },
  dialogTitle: {
    fontSize: fs(18),
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: rs(8),
  },
  dialogBody: {
    fontSize: fs(13.5),
    lineHeight: rs(20),
    textAlign: 'center',
    marginBottom: rs(14),
  },
  reminderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    paddingHorizontal: rs(12),
    paddingVertical: rs(10),
    borderRadius: rs(12),
    borderWidth: 1,
    marginBottom: rs(18),
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  reminderText: {
    fontSize: fs(12.5),
    fontWeight: '600',
  },
  dialogBtn: {
    borderRadius: rs(14),
    paddingVertical: rs(13),
    paddingHorizontal: rs(28),
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  dialogBtnText: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  submittedWrap: {
    alignItems: 'center',
    paddingVertical: rs(14),
  },
  fieldLabel: {
    fontSize: fs(13.5),
    fontWeight: '700',
    marginBottom: rs(8),
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
  },
  topicChip: {
    paddingHorizontal: rs(12),
    paddingVertical: rs(8),
    borderRadius: rs(20),
    borderWidth: 1,
  },
  topicChipText: {
    fontSize: fs(12.5),
    fontWeight: '600',
  },
  bookingRow: {
    flexDirection: 'row',
  },
  bookingPill: {
    paddingHorizontal: rs(12),
    paddingVertical: rs(8),
    borderRadius: rs(12),
    borderWidth: 1,
    marginRight: rs(8),
  },
  bookingPillId: {
    fontSize: fs(12.5),
    fontWeight: '700',
  },
  bookingPillSub: {
    fontSize: fs(11.5),
    marginTop: rs(2),
  },
  textArea: {
    borderWidth: 1,
    borderRadius: rs(14),
    padding: rs(14),
    minHeight: rs(92),
    textAlignVertical: 'top',
    fontSize: fs(14),
  },
  formInput: {
    borderWidth: 1,
    borderRadius: rs(12),
    paddingHorizontal: rs(14),
    paddingVertical: rs(11),
    fontSize: fs(13.5),
  },
  optionalTag: {
    fontWeight: '500',
    fontSize: fs(12),
  },
  customTopicInput: {
    marginTop: rs(10),
  },
  enquiryPrivacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    borderWidth: 1,
    borderRadius: rs(12),
    paddingHorizontal: rs(12),
    paddingVertical: rs(9),
    marginTop: rs(12),
  },
  enquiryPrivacyText: {
    flex: 1,
    fontSize: fs(11.5),
    lineHeight: rs(16),
  },
  errorText: {
    fontSize: fs(12),
    marginTop: rs(6),
  },
  submitBtn: {
    marginTop: rs(16),
    borderRadius: rs(14),
    paddingVertical: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    fontSize: fs(15),
    fontWeight: '700',
  },
});
