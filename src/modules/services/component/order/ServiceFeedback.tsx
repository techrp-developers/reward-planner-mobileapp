import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import OrderItemCard from '../../../../modules/common/order/OrderItemCard';
import { submitServiceFeedback } from '../../api/OrderAPI';
import type { HomeStackParamList } from '../../navigation/type';
import { useServicesTheme } from '../../utils/useServicesTheme';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';

type Nav = NativeStackNavigationProp<HomeStackParamList>;
type RouteT = RouteProp<HomeStackParamList, 'ServiceFeedback'>;

const FACES = ['😞', '🙁', '😐', '🙂', '🤩'];

const EXPERIENCE_LABELS = ['Very Poor', 'Poor', 'Average', 'Good', 'Excellent'];
const EASE_LABELS = ['Very Difficult', 'Difficult', 'Neutral', 'Easy', 'Very Easy'];
const EXPERT_LABELS = ['Very Poor', 'Poor', 'Neutral', 'Good', 'Excellent'];
const COMPLETION_OPTIONS = [
  { label: 'Faster than expected', value: 'fast' },
  { label: 'On time', value: 'on_time' },
  { label: 'Delayed', value: 'delayed' },
];

const CONFIDENCE_OPTIONS = [
  { label: 'Yes, completely', value: 'high' },
  { label: 'Mostly', value: 'medium' },
  { label: 'Not really', value: 'low' },
];

const REUSE_OPTIONS = [
  { label: 'Definitely', value: 'definitely' },
  { label: 'Maybe', value: 'maybe' },
  { label: 'Unlikely', value: 'unlikely' },
];

export default function ServiceFeedback() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<Nav>();
  const servicesTheme = useServicesTheme();
  const bottomTabsInset = useBottomTabsInset();
  const route = useRoute<RouteT>();
  const {
    service_order_id,
    parent_order_id,
    order_ref,
    service_name,
    variant_name,
    image_url,
  } = route.params;

  const [rating, setRating] = useState(0);
  const [easeRating, setEaseRating] = useState(0);
  const [expertRating, setExpertRating] = useState(0);
  const [completionTime, setCompletionTime] = useState('');
  const [confidence, setConfidence] = useState('');
  const [reuseIntent, setReuseIntent] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const submitDisabled = rating === 0 || submitting || submitted;

  const handleSubmit = async () => {
    if (submitted) return;
    if (!rating) {
      Alert.alert('Rating required', 'Please rate your overall service experience.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await submitServiceFeedback({
        service_order_id,
        rating,
        ease_rating: easeRating || undefined,
        expert_rating: expertRating || undefined,
        completion_time: completionTime || undefined,
        confidence: confidence || undefined,
        reuse_intent: reuseIntent || undefined,
        comment,
      });

      if (res?.success) {
        setSubmitted(true);
        Alert.alert('Thank you!', 'Your feedback has been submitted successfully.', [
          {
            text: translateUi('common:ok'),
            onPress: () => navigation.navigate('ServiceOrderDetail', { parent_order_id }),
          },
        ]);
        return;
      }

      Alert.alert('Submission failed', res?.message || 'Unable to submit feedback.');
    } catch (err: any) {
      Alert.alert('Submission failed', err?.message || 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: servicesTheme.colors.background }]}>
      <Header
        title="Service Feedback"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomTabsInset + 34 }]}
      >
        <View style={styles.intro}>
          <Text style={[styles.introTitle, { color: servicesTheme.colors.textStrong }]}>How did we do? 💬</Text>
          <Text style={[styles.introText, { color: servicesTheme.colors.muted }]}>
            Your feedback takes under a minute and helps us make every service better.
          </Text>
        </View>

        <OrderItemCard
          image={
            image_url ? (
              <Image source={{ uri: image_url }} style={styles.productImage} />
            ) : (
              <MaterialCommunityIcons name="file-document-outline" size={34} color={servicesTheme.colors.primary} />
            )
          }
          title={service_name || 'Service'}
          weight={variant_name || 'Tell us about your completed service'}
          orderId={order_ref}
        />

        <StarRatingCard
          title="How was your experience with this service?"
          rating={rating}
          onChange={setRating}
        />

        <IconScaleCard
          title="How easy was it to complete this service on our app?"
          value={easeRating}
          labels={EASE_LABELS}
          onChange={setEaseRating}
        />

        <IconScaleCard
          title="How was your experience with our Service Expert?"
          value={expertRating}
          labels={EXPERT_LABELS}
          onChange={setExpertRating}
        />

        <OptionCard
          title="Was your service completed within the expected time?"
          options={COMPLETION_OPTIONS}
          value={completionTime}
          onChange={setCompletionTime}
        />

        <OptionCard
          title="Did you feel confident that your service was handled correctly?"
          options={CONFIDENCE_OPTIONS}
          value={confidence}
          onChange={setConfidence}
        />

        <OptionCard
          title="Would you use this service again?"
          options={REUSE_OPTIONS}
          value={reuseIntent}
          onChange={setReuseIntent}
        />

        <View style={[styles.commentSection, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.colors.border }]}>
          <Text style={[styles.commentTitle, { color: servicesTheme.colors.textStrong }]}>Anything you’d like us to improve?</Text>
          <Text style={[styles.optionalTag, { color: servicesTheme.colors.subtle }]}>Optional</Text>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Tell us what went well or what we can fix…"
            placeholderTextColor={servicesTheme.colors.subtle}
            multiline
            textAlignVertical="top"
            style={[styles.commentInput, { backgroundColor: servicesTheme.colors.surfaceAlt, borderColor: servicesTheme.colors.border, color: servicesTheme.colors.text }]}
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          disabled={submitDisabled}
          onPress={handleSubmit}
          style={[styles.submitButton, { backgroundColor: servicesTheme.colors.button }, submitDisabled && styles.submitButtonDisabled]}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Text style={styles.submitText}>{submitted ? 'Feedback submitted' : translateUi('common:submit')}</Text>
              <MaterialCommunityIcons name={submitted ? 'check-circle-outline' : 'send-outline'} size={18} color="#FFF" />
            </>
          )}
        </TouchableOpacity>
        {!rating ? <Text style={[styles.hintText, { color: servicesTheme.colors.subtle }]}>Pick an overall rating to submit</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Header({
  title,
  onBack,
}: {
  title: string;
  onBack: () => void;
}) {
  const servicesTheme = useServicesTheme();

  return (
    <View style={[styles.header, { backgroundColor: servicesTheme.colors.surface, borderBottomColor: servicesTheme.colors.divider }]}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={onBack}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <MaterialCommunityIcons name="chevron-left" size={30} color={servicesTheme.colors.text} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: servicesTheme.colors.textStrong }]}>{title}</Text>
    </View>
  );
}

function FaceRow({ value, labels, onChange, big = false }: {
  value: number;
  labels: string[];
  onChange: (value: number) => void;
  big?: boolean;
}) {
  const servicesTheme = useServicesTheme();
  return (
    <>
      <View style={styles.faceRow}>
        {FACES.map((face, index) => {
          const option = index + 1;
          const selected = option === value;
          return (
            <TouchableOpacity
              key={option}
              activeOpacity={0.8}
              onPress={() => onChange(option)}
              accessibilityRole="button"
              accessibilityLabel={labels[index]}
              accessibilityState={{ selected }}
              style={[
                styles.faceItem,
                big && styles.faceItemBig,
                { backgroundColor: selected ? servicesTheme.colors.button : servicesTheme.colors.surfaceAlt },
                !selected && value > 0 && styles.faceDim,
              ]}
            >
              <Text style={[styles.faceEmoji, big && styles.faceEmojiBig]}>{face}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={[styles.faceCaption, { color: value ? servicesTheme.colors.textStrong : servicesTheme.colors.subtle }]}>
        {value ? labels[value - 1] : 'Tap a face to rate'}
      </Text>
    </>
  );
}

function StarRatingCard({ title, rating, onChange }: { title: string; rating: number; onChange: (value: number) => void }) {
  const servicesTheme = useServicesTheme();
  return (
    <View style={[styles.card, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.isDark ? servicesTheme.colors.border : 'transparent' }]}>
      <Text style={[styles.cardTitle, { color: servicesTheme.colors.textStrong }]}>{title}</Text>
      <FaceRow value={rating} labels={EXPERIENCE_LABELS} onChange={onChange} big />
    </View>
  );
}

function IconScaleCard({ title, value, labels, onChange }: {
  title: string;
  value: number;
  labels: string[];
  onChange: (value: number) => void;
}) {
  const servicesTheme = useServicesTheme();
  return (
    <View style={[styles.card, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.isDark ? servicesTheme.colors.border : 'transparent' }]}>
      <Text style={[styles.cardTitle, { color: servicesTheme.colors.textStrong }]}>{title}</Text>
      <FaceRow value={value} labels={labels} onChange={onChange} />
    </View>
  );
}

function OptionCard({ title, options, value, onChange }: {
  title: string;
  options: Array<{ label: string; value: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  const servicesTheme = useServicesTheme();
  return (
    <View style={[styles.card, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.isDark ? servicesTheme.colors.border : 'transparent' }]}>
      <Text style={[styles.cardTitle, { color: servicesTheme.colors.textStrong }]}>{title}</Text>
      <View style={styles.chipWrap}>
        {options.map(option => {
          const selected = option.value === value;
          return (
            <TouchableOpacity
              key={option.value}
              activeOpacity={0.8}
              onPress={() => onChange(selected ? '' : option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[
                styles.pill,
                { backgroundColor: selected ? servicesTheme.colors.button : servicesTheme.colors.surfaceAlt },
              ]}
            >
              {selected ? <MaterialCommunityIcons name="check" size={15} color="#FFFFFF" /> : null}
              <Text style={[styles.pillText, { color: selected ? '#FFFFFF' : servicesTheme.colors.text }]}>{option.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E4E4E4',
    backgroundColor: '#FFFFFF',
  },
  backButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, marginLeft: 8, fontSize: 16, color: '#374151', fontWeight: '600' },
  scroll: { padding: 16, paddingBottom: 34, gap: 12 },
  intro: { paddingHorizontal: 2, marginBottom: 2 },
  introTitle: { fontSize: 22, fontFamily: 'Manrope', fontWeight: '800', letterSpacing: -0.3 },
  introText: { fontSize: 13.5, lineHeight: 20, marginTop: 4 },
  productImage: { width: 48, height: 48, resizeMode: 'contain' },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: { fontSize: 15, fontFamily: 'Manrope', fontWeight: '700', lineHeight: 21, marginBottom: 14 },
  faceRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  faceItem: { flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  faceItemBig: { height: 60, borderRadius: 18 },
  faceDim: { opacity: 0.55 },
  faceEmoji: { fontSize: 26 },
  faceEmojiBig: { fontSize: 30 },
  faceCaption: { marginTop: 12, textAlign: 'center', fontSize: 13.5, fontWeight: '700' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 15, paddingVertical: 10 },
  pillText: { fontSize: 13.5, fontWeight: '600' },
  commentSection: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    padding: 18,
  },
  commentTitle: { fontSize: 15, fontFamily: 'Manrope', fontWeight: '700' },
  optionalTag: { fontSize: 11.5, marginTop: 2, marginBottom: 10 },
  commentInput: {
    minHeight: 112,
    borderWidth: 0,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
  },
  submitButton: {
    height: 54,
    borderRadius: 27,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  submitButtonDisabled: { opacity: 0.4 },
  submitText: { color: '#FFF', fontSize: 15.5, fontWeight: '700' },
  hintText: { textAlign: 'center', fontSize: 12, marginTop: 2 },
});
