import type { ImageSourcePropType } from 'react-native';
import type { SessionMode } from '../navigation/types';

export type MindTopicId =
  | 'work-stress'
  | 'anxiety'
  | 'sleep'
  | 'burnout'
  | 'relationships'
  | 'career';

export interface MindTopic {
  id: MindTopicId;
  label: string;
  subtitle: string;
  concernQuery: string;
  serviceId: string;
}

export interface MoodCheckinOption {
  id: string;
  label: string;
  nudge: string;
  suggestedServiceId?: string;
}

export interface WellnessQuote {
  id: string;
  eyebrow: string;
  text: string;
  reflectionTip: string;
}

export interface WellnessService {
  id: string;
  kind: 'single' | 'package';
  title: string;
  shortTitle: string;
  description: string;
  suitableFor?: string[];
  whatToExpect?: string | null;
  price: number;
  onlinePrice?: number;
  offlinePrice?: number | null;
  durationMinutes: number;
  sessionsCount: number;
  validityWeeks?: number;
  targetAudience?: string | null;
  modes: SessionMode[];
  modeTags: string[];
  tags: string[];
  counsellorIds: string[];
  isFeatured?: boolean;
}

export interface Counsellor {
  id: string;
  name: string;
  initials: string;
  qualification: string;
  experienceYears: number;
  languages: string[];
  partnerName: string;
  modes: SessionMode[];
  specialties: string[];
  centreCity?: string | null;
  centreAddress?: string | null;
  timeSlots?: string[];
  accentColor: string;
}

export function getServicePriceForMode(
  service: WellnessService,
  mode: SessionMode,
): number {
  if (mode === 'in_person' && typeof service.offlinePrice === 'number') {
    return service.offlinePrice;
  }
  return typeof service.onlinePrice === 'number'
    ? service.onlinePrice
    : service.price;
}

export interface BookingDateOption { 
  id: string;
  dayShort: string;
  dayNum: string;
  monthYear: string;
  fullDateLabel: string;
  isoDate: string;
  daysFromNow: number;
  hoursFromNow: number;
}

export type BookingStatus = 'upcoming' | 'completed' | 'cancelled';

export interface WellnessBooking {
  id: string;
  serviceId: string;
  serviceTitle: string;
  shortTitle: string;
  durationMinutes: number;
  sessionsCount: number;
  counsellorId: string;
  counsellorName: string;
  counsellorInitials: string;
  partnerName: string;
  mode: SessionMode;
  dateLabel: string;
  dayShort: string;
  isoDate: string;
  timeSlot: string;
  daysFromNow: number;
  hoursUntilSession: number;
  sessionFee: number;
  pointsUsed: number;
  amountPaid: number;
  paymentMethodLabel: string;
  status: BookingStatus;
  createdAt: string;
  calendarAdded?: boolean;
}

export interface WellnessRefund {
  id: string;
  bookingId: string;
  serviceTitle: string;
  counsellorName: string;
  refundAmount: number;
  pointsRestored: number;
  requestedDateLabel: string;
  expectedTimeline: string;
  status: 'In progress' | 'Refunded';
  reason: string;
}

export interface WellnessComplaint {
  id: string;
  bookingId?: string;
  category: string;
  details: string;
  createdAtLabel: string;
}

export interface WellnessEnquiry {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  location?: string;
  topic: string;
  createdAtLabel: string;
}

export interface WellnessHelpline {
  id: string;
  label: string;
  subtitle: string;
  phone: string;
  phoneDial?: string;
  kind?: 'emergency' | 'primary' | 'partner';
}

export const CANCELLATION_WINDOW_HOURS = 12;
export const REFUND_WORKING_DAYS = '5–7';
export const EMERGENCY_CALL_NUMBER = '112';
export const TELE_MANAS_NUMBER = '14416';
export const MPOWER_MINDS_NUMBER = '1800-120-820050';
export const AASRA_NUMBER = '02227546669';

export const SUPPORT_HELPLINES: WellnessHelpline[] = [
  {
    id: 'mpower-minds',
    label: 'MPower Minds',
    subtitle: '24×7 mental health support line',
    phone: MPOWER_MINDS_NUMBER,
  },
  {
    id: 'aasra',
    label: 'AASRA',
    subtitle: '24×7 crisis & emotional support helpline',
    phone: AASRA_NUMBER,
  },
];

export const WELLNESS_QUOTES: WellnessQuote[] = [
  {
    id: 'quote-pause',
    eyebrow: 'DAILY WELLNESS THOUGHT',
    text: 'Taking a moment to pause is not falling behind — it is how you stay grounded for what truly matters.',
    reflectionTip: 'Mindful pause · Take three slow breaths',
  },
  {
    id: 'quote-checkin',
    eyebrow: 'GOOD THOUGHT FOR TODAY',
    text: 'Your mind deserves the same gentle care and check-ins you give to everything else in your day.',
    reflectionTip: 'Self-care · Check in with how you feel',
  },
  {
    id: 'quote-clarity',
    eyebrow: 'WELLBEING REFLECTION',
    text: 'Clarity rarely comes from rushing. Slow down, soften your shoulders, and give yourself room to think.',
    reflectionTip: 'Calm focus · One step at a time',
  },
  {
    id: 'quote-support',
    eyebrow: 'PRATYAYA GOOD THOUGHT',
    text: 'Asking for support is a quiet form of strength. You never have to carry everything alone.',
    reflectionTip: 'Openness · Safe, confidential support',
  },
  {
    id: 'quote-rest',
    eyebrow: 'DAILY MINDFULNESS',
    text: 'Small moments of rest compound into steady resilience, one peaceful boundary at a time.',
    reflectionTip: 'Balance · Protect a quiet five minutes',
  },
  {
    id: 'quote-gentle',
    eyebrow: 'GOOD THOUGHT FOR TODAY',
    text: 'Progress on your wellbeing is measured in gentler mornings and honest pauses, not perfect days.',
    reflectionTip: 'Kindness · Be patient with yourself',
  },
];

export function getDailyWellnessQuoteIndex(date: Date = new Date()): number {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diffMs = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diffMs / 86400000);
  return Math.abs(dayOfYear) % WELLNESS_QUOTES.length;
}

export const MIND_TOPICS: MindTopic[] = [
  {
    id: 'work-stress',
    label: 'Work stress',
    subtitle: 'Load & balance',
    concernQuery: 'Stress',
    serviceId: 'one-on-one',
  },
  {
    id: 'anxiety',
    label: 'Anxiety',
    subtitle: 'Calm & breath',
    concernQuery: 'Anxiety',
    serviceId: 'one-on-one',
  },
  {
    id: 'sleep',
    label: 'Sleep & rest',
    subtitle: 'Fatigue & rhythm',
    concernQuery: 'Sleep',
    serviceId: 'one-on-one',
  },
  {
    id: 'burnout',
    label: 'Burnout',
    subtitle: 'Energy & reset',
    concernQuery: 'Burnout',
    serviceId: 'one-on-one',
  },
  {
    id: 'relationships',
    label: 'Relationships',
    subtitle: 'Bonds & family',
    concernQuery: 'Couples',
    serviceId: 'relationship',
  },
  {
    id: 'career',
    label: 'Career',
    subtitle: 'Growth & clarity',
    concernQuery: 'Career',
    serviceId: 'career',
  },
];

export const MOOD_CHECKINS: MoodCheckinOption[] = [
  {
    id: 'calm',
    label: 'Calm',
    nudge: 'Glad today feels steady. A 1-minute breath helps keep this clarity.',
  },
  {
    id: 'balanced',
    label: 'Okay',
    nudge: 'Steady days are great for gentle check-ins and protecting quiet breaks.',
  },
  {
    id: 'stressed',
    label: 'Stressed',
    nudge: 'Unloading work pressure with a counsellor can bring quick relief.',
    suggestedServiceId: 'one-on-one',
  },
  {
    id: 'tired',
    label: 'Tired',
    nudge: 'Rest matters. Consider talking through sleep or burnout patterns.',
    suggestedServiceId: 'one-on-one',
  },
  {
    id: 'low',
    label: 'Low',
    nudge: 'You do not have to carry a heavy day alone. Private support is ready.',
    suggestedServiceId: 'one-on-one',
  },
];

export interface SuryaNamaskarStep {
  step: number;
  id: string;
  name: string;
  englishName: string;
  breathCue: string;
  instruction: string;
  image: ImageSourcePropType;
}

const SURYA_STEP_IMAGES = {
  pranamasana: require('../assets/yoga/surya_01_pranamasana.png'),
  hastaUttanasana: require('../assets/yoga/surya_02_hasta_uttanasana.png'),
  hastapadasana: require('../assets/yoga/surya_03_hastapadasana.png'),
  ashwaRight: require('../assets/yoga/surya_04_ashwa_right.png'),
  dandasana: require('../assets/yoga/surya_05_dandasana.png'),
  ashtanga: require('../assets/yoga/surya_06_ashtanga.png'),
  bhujangasana: require('../assets/yoga/surya_07_bhujangasana.png'),
  parvatasana: require('../assets/yoga/surya_08_parvatasana.png'),
  ashwaLeft: require('../assets/yoga/surya_09_ashwa_left.png'),
} as const;

export const SURYA_NAMASKAR_STEPS: readonly SuryaNamaskarStep[] = [
  {
    step: 1,
    id: 'step-1',
    name: 'Pranamasana',
    englishName: 'Prayer Pose',
    breathCue: 'Exhale',
    instruction:
      'Stand upright with feet together and press your palms gently at chest center.',
    image: SURYA_STEP_IMAGES.pranamasana,
  },
  {
    step: 2,
    id: 'step-2',
    name: 'Hasta Uttanasana',
    englishName: 'Raised Arms',
    breathCue: 'Inhale',
    instruction:
      'Sweep both arms overhead, lift through the ribs, and arch back softly.',
    image: SURYA_STEP_IMAGES.hastaUttanasana,
  },
  {
    step: 3,
    id: 'step-3',
    name: 'Hastapadasana',
    englishName: 'Forward Fold',
    breathCue: 'Exhale',
    instruction:
      'Hinge smoothly from your hips and bring palms down beside your feet.',
    image: SURYA_STEP_IMAGES.hastapadasana,
  },
  {
    step: 4,
    id: 'step-4',
    name: 'Ashwa Sanchalanasana',
    englishName: 'Equestrian Lunge',
    breathCue: 'Inhale',
    instruction:
      'Step your right leg far back, lower the knee gently, and look forward.',
    image: SURYA_STEP_IMAGES.ashwaRight,
  },
  {
    step: 5,
    id: 'step-5',
    name: 'Dandasana',
    englishName: 'Plank Pose',
    breathCue: 'Hold breath',
    instruction:
      'Step your left leg back to hold a straight, steady plank over both palms.',
    image: SURYA_STEP_IMAGES.dandasana,
  },
  {
    step: 6,
    id: 'step-6',
    name: 'Ashtanga Namaskara',
    englishName: 'Eight-Limbed Salute',
    breathCue: 'Exhale',
    instruction:
      'Lower knees, chest, and chin lightly toward the floor with hips slightly raised.',
    image: SURYA_STEP_IMAGES.ashtanga,
  },
  {
    step: 7,
    id: 'step-7',
    name: 'Bhujangasana',
    englishName: 'Cobra Pose',
    breathCue: 'Inhale',
    instruction:
      'Glide forward and lift your chest upward softly while keeping shoulders relaxed.',
    image: SURYA_STEP_IMAGES.bhujangasana,
  },
  {
    step: 8,
    id: 'step-8',
    name: 'Parvatasana',
    englishName: 'Mountain Pose',
    breathCue: 'Exhale',
    instruction:
      'Lift hips upward into an inverted V shape and lengthen the spine gently.',
    image: SURYA_STEP_IMAGES.parvatasana,
  },
  {
    step: 9,
    id: 'step-9',
    name: 'Ashwa Sanchalanasana',
    englishName: 'Opposite Lunge',
    breathCue: 'Inhale',
    instruction:
      'Step your opposite foot forward between your hands and open your chest.',
    image: SURYA_STEP_IMAGES.ashwaLeft,
  },
  {
    step: 10,
    id: 'step-10',
    name: 'Hastapadasana',
    englishName: 'Forward Fold',
    breathCue: 'Exhale',
    instruction:
      'Bring both feet together at the front and relax your head softly forward.',
    image: SURYA_STEP_IMAGES.hastapadasana,
  },
  {
    step: 11,
    id: 'step-11',
    name: 'Hasta Uttanasana',
    englishName: 'Raised Arms',
    breathCue: 'Inhale',
    instruction:
      'Rise tall, sweep arms smoothly overhead, and lengthen through the upper back.',
    image: SURYA_STEP_IMAGES.hastaUttanasana,
  },
  {
    step: 12,
    id: 'step-12',
    name: 'Pranamasana',
    englishName: 'Prayer Pose',
    breathCue: 'Exhale',
    instruction:
      'Lower folded palms gently back to your heart center and breathe calmly.',
    image: SURYA_STEP_IMAGES.pranamasana,
  },
];

export const BREATH_PHASES = [
  { id: 'inhale', label: 'Inhale', guidance: 'Breathe in slowly', seconds: 4 },
  { id: 'hold-in', label: 'Hold In', guidance: 'Hold lungs full', seconds: 4 },
  { id: 'exhale', label: 'Exhale', guidance: 'Breathe out slowly', seconds: 4 },
  { id: 'hold-out', label: 'Hold Out', guidance: 'Hold lungs empty', seconds: 4 },
] as const;

export const WELLNESS_SERVICES: WellnessService[] = [
  {
    id: 'free-intro-15',
    kind: 'single',
    title: 'Free demo for 15 min',
    shortTitle: '15-min Demo',
    description:
      'Private 15-minute online call with a counsellor (one free session per user).',
    price: 0,
    onlinePrice: 0,
    offlinePrice: null,
    durationMinutes: 15,
    sessionsCount: 1,
    targetAudience: 'all_users_once',
    modes: ['online'],
    modeTags: ['Free · 15 min', 'Demo session', 'Online'],
    tags: ['free', 'demo', '15 min', 'complimentary'],
    counsellorIds: ['dr-meera', 'rohan-deshmukh', 'neha-patwardhan'],
  },
  {
    id: 'one-on-one',
    kind: 'single',
    title: 'Single Session',
    shortTitle: 'Single Session',
    description:
      'A one-on-one counselling session for individuals who would like a safe, confidential and non-judgmental space to discuss their current concerns. The session helps clients explore their thoughts, emotions and experiences, gain a better understanding of their situation, and identify possible ways forward.',
    suitableFor: [
      'Managing work-related stress or emotional overwhelm.',
      'Navigating relationships or family concerns.',
      'Coping with difficult emotions or life transitions.',
      'Exploring a concern before deciding on ongoing counselling.',
    ],
    whatToExpect:
      "An initial understanding of the concern, emotional support, and relevant coping strategies or next steps, depending on the client's needs.",
    price: 1100,
    onlinePrice: 1100,
    offlinePrice: 1400,
    durationMinutes: 50,
    sessionsCount: 1,
    modes: ['online', 'in_person'],
    modeTags: ['1 session · 50 min', 'Online · ₹1,100', 'Offline · ₹1,400'],
    tags: [
      'stress',
      'workplace stress',
      'anxiety',
      'burnout',
      'self-esteem',
      'body image',
      'relationship',
      'marital conflicts',
      'lgbtq+',
      'emotional well-being',
      'sleep',
      'fatigue',
      'personal',
    ],
    counsellorIds: ['dr-meera', 'rohan-deshmukh', 'neha-patwardhan'],
    isFeatured: true,
  },
  {
    id: 'relationship',
    kind: 'single',
    title: 'Relationship Counselling',
    shortTitle: 'Relationship',
    description:
      'Individual one-on-one counselling for relationship and marital conflicts, family concerns, communication difficulties, and boundaries in a safe, confidential space.',
    suitableFor: [
      'Navigating relationships or marital conflicts.',
      'Improving healthy communication and boundaries.',
      'Working through family expectations or interpersonal patterns.',
    ],
    whatToExpect:
      "An initial understanding of the relationship concern, emotional support, and relevant coping strategies or next steps, depending on the client's needs.",
    price: 1100,
    onlinePrice: 1100,
    offlinePrice: 1400,
    durationMinutes: 50,
    sessionsCount: 1,
    modes: ['online', 'in_person'],
    modeTags: ['1 session · 50 min', 'Online · ₹1,100', 'Offline · ₹1,400'],
    tags: ['relationships', 'couples', 'marriage', 'marital conflicts', 'family'],
    counsellorIds: ['neha-patwardhan', 'dr-meera'],
  },
  {
    id: 'career',
    kind: 'single',
    title: 'Career Counselling',
    shortTitle: 'Career',
    description:
      'Confidential one-on-one guidance for workplace stress, burnout, career transitions, confidence, and adjusting to professional challenges.',
    suitableFor: [
      'Managing work-related stress or burnout concerns.',
      'Adjusting to workplace or role changes.',
      'Building confidence, boundaries, and clarity at work.',
    ],
    whatToExpect:
      'An initial understanding of your workplace concern, emotional support, and practical coping strategies or next steps tailored to your needs.',
    price: 1100,
    onlinePrice: 1100,
    offlinePrice: 1400,
    durationMinutes: 50,
    sessionsCount: 1,
    modes: ['online', 'in_person'],
    modeTags: ['1 session · 50 min', 'Online · ₹1,100', 'Offline · ₹1,400'],
    tags: ['career', 'work', 'workplace stress', 'growth', 'direction', 'burnout'],
    counsellorIds: ['rohan-deshmukh', 'dr-meera'],
  },
  {
    id: 'starter-pack-3',
    kind: 'package',
    title: 'Starter Package',
    shortTitle: 'Starter Pack',
    description:
      'A short-term counselling package for individuals who want to explore a concern beyond a single conversation. Across the sessions, clients can develop a clearer understanding of their emotional experiences, identify recurring thoughts or behavioural patterns, and begin exploring healthier ways to respond to challenging situations.',
    suitableFor: [
      'Understanding stress triggers and emotional responses.',
      'Adjusting to workplace or personal changes.',
      'Exploring recurring interpersonal difficulties.',
      'Beginning to build emotional awareness and coping skills.',
    ],
    whatToExpect:
      'Initial exploration of the concern, identification of patterns or triggers, and the beginning of a personalised approach to managing the difficulty.',
    price: 3100,
    onlinePrice: 3100,
    offlinePrice: 4000,
    durationMinutes: 50,
    sessionsCount: 3,
    validityWeeks: 12,
    modes: ['online', 'in_person'],
    modeTags: ['3 sessions × 50 min', 'Online · ₹3,100', 'Offline · ₹4,000'],
    tags: ['package', 'starter', 'stress', 'emotional awareness', 'coping skills', '3 sessions'],
    counsellorIds: ['dr-meera', 'rohan-deshmukh', 'neha-patwardhan'],
    isFeatured: true,
  },
  {
    id: 'support-pack-5',
    kind: 'package',
    title: 'Support Package',
    shortTitle: 'Support Pack',
    description:
      "A structured counselling package for individuals who would benefit from continued support in understanding and working through personal or professional challenges. The sessions provide space to explore underlying concerns, examine unhelpful thought and behaviour patterns, and practise coping strategies suited to the individual's needs.",
    suitableFor: [
      'Ongoing work stress, burnout concerns or difficulty maintaining boundaries.',
      'Anxiety, overthinking or challenges with emotional regulation.',
      'Relationship concerns and communication difficulties.',
      'Self-esteem, confidence and adjustment challenges.',
    ],
    whatToExpect:
      "Continued exploration, personalised coping strategies, reflection on progress, and adjustments to the approach based on the client's experiences.",
    price: 5200,
    onlinePrice: 5200,
    offlinePrice: 6700,
    durationMinutes: 50,
    sessionsCount: 5,
    validityWeeks: 16,
    modes: ['online', 'in_person'],
    modeTags: ['5 sessions × 50 min', 'Online · ₹5,200', 'Offline · ₹6,700'],
    tags: ['package', 'support', 'burnout', 'anxiety', 'overthinking', 'self-esteem', '5 sessions'],
    counsellorIds: ['dr-meera', 'rohan-deshmukh', 'neha-patwardhan'],
    isFeatured: true,
  },
  {
    id: 'care-for-her',
    kind: 'package',
    title: 'CareForHER Package',
    shortTitle: 'CareForHER',
    description:
      'Designed specifically for female employees · Life transition, personal well-being & return to work support',
    suitableFor: [
      'Life transitions and personal milestones',
      'Personal well-being and emotional balance',
      'Smooth return-to-work support and boundaries',
    ],
    whatToExpect:
      '3 confidential 45-minute sessions around life transitions, personal well-being, and return-to-work confidence.',
    price: 3000,
    onlinePrice: 3000,
    offlinePrice: 3000,
    durationMinutes: 45,
    sessionsCount: 3,
    validityWeeks: 12,
    targetAudience: 'female_employees',
    modes: ['online', 'in_person'],
    modeTags: ['Package', 'For female employees', '45 min each'],
    tags: [
      'package',
      'careforher',
      'care for her',
      'female',
      'women',
      'life transition',
      'personal well-being',
      'return to work',
      'stress',
      'wellbeing',
    ],
    counsellorIds: ['dr-meera', 'neha-patwardhan'],
    isFeatured: true,
  },
];

export interface WellnessProgramNote {
  label: string;
  text: string;
}

export const PRATYAYA_PROGRAM_NOTES: readonly WellnessProgramNote[] = [
  { label: 'Format', text: 'Individual, one-on-one sessions.' },
  {
    label: 'Approach',
    text: 'Client-centred and tailored to individual concerns and needs.',
  },
  {
    label: 'Areas of expertise',
    text: 'Trained and qualified counsellors supporting workplace stress and burnout, self-esteem, anxiety, body image, relationship and marital conflicts, LGBTQ+ related concerns, and emotional well-being.',
  },
  {
    label: 'Confidentiality',
    text: 'Client information and session discussions are handled confidentially, subject to applicable legal and professional exceptions.',
  },
  {
    label: 'Booking',
    text: "Sessions are subject to the counsellor's available slots.",
  },
  {
    label: 'Package suitability',
    text: "The number of sessions is a service option, not a guarantee of therapeutic outcomes. The appropriate duration of counselling depends on the individual's concerns and progress.",
  },
];

export const COUNSELLORS: Counsellor[] = [
  {
    id: 'dr-meera',
    name: 'Dr. Meera Kulkarni',
    initials: 'MK',
    qualification: 'M.Phil Clinical Psychology',
    experienceYears: 8,
    languages: ['English', 'Hindi', 'Marathi'],
    partnerName: 'Pratyaya Wellbeing',
    modes: ['online', 'in_person'],
    specialties: ['Stress & burnout', 'Anxiety', 'Personal wellbeing'],
    accentColor: '#1F2937',
  },
  {
    id: 'rohan-deshmukh',
    name: 'Rohan Deshmukh',
    initials: 'RD',
    qualification: 'MA Counselling Psychology',
    experienceYears: 6,
    languages: ['English', 'Hindi', 'Marathi'],
    partnerName: 'Pratyaya Wellbeing',
    modes: ['online', 'in_person'],
    specialties: ['Work stress', 'Career transitions', 'Burnout recovery'],
    accentColor: '#374151',
  },
  {
    id: 'neha-patwardhan',
    name: 'Neha Patwardhan',
    initials: 'NP',
    qualification: 'M.Sc Marriage & Family Therapy',
    experienceYears: 9,
    languages: ['English', 'Hindi', 'Marathi'],
    partnerName: 'Pratyaya Wellbeing',
    modes: ['online', 'in_person'],
    specialties: ['Couples therapy', 'Family dynamics', 'Communication'],
    centreCity: 'Pune',
    centreAddress: 'Pratyaya Mental Well-being Centre, FC Road, Pune',
    accentColor: '#4B5563',
  },
];

export const TIME_SLOTS = ['10:00', '11:30', '13:00', '15:00', '17:30', '19:00'];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function buildUpcomingBookingDates(
  referenceDate: Date = new Date(),
  count = 5,
): BookingDateOption[] {
  const results: BookingDateOption[] = [];
  const cursor = new Date(referenceDate);
  cursor.setHours(13, 0, 0, 0);

  let offsetDays = 1;
  while (results.length < count && offsetDays < 21) {
    const candidate = new Date(cursor);
    candidate.setDate(cursor.getDate() + offsetDays);
    const dayOfWeek = candidate.getDay();

    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      const dayShort = DAY_NAMES[dayOfWeek];
      const dayNum = String(candidate.getDate());
      const monthName = MONTH_NAMES[candidate.getMonth()];
      const year = candidate.getFullYear();
      const isoDate = `${year}-${String(candidate.getMonth() + 1).padStart(2, '0')}-${String(
        candidate.getDate(),
      ).padStart(2, '0')}`;

      results.push({
        id: isoDate,
        dayShort,
        dayNum,
        monthYear: `${monthName} ${year}`,
        fullDateLabel: `${dayShort}, ${dayNum} ${monthName}`,
        isoDate,
        daysFromNow: offsetDays,
        hoursFromNow: offsetDays * 24,
      });
    }

    offsetDays += 1;
  }

  return results;
}

export function formatIsoDateReadable(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (Number.isNaN(date.getTime())) return isoDate;
  return `${DAY_NAMES[date.getDay()]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
}

export function createBookingDateOptionFromIso(
  isoDate: string,
  referenceDate: Date = new Date(),
): BookingDateOption | null {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  const target = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (Number.isNaN(target.getTime())) return null;

  const dayOfWeek = target.getDay();
  if (dayOfWeek === 0 || dayOfWeek === 6) return null;

  const refNoon = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    12,
    0,
    0,
    0,
  );
  const daysFromNow = Math.round(
    (target.getTime() - refNoon.getTime()) / 86400000,
  );
  if (daysFromNow < 1) return null;

  const dayShort = DAY_NAMES[dayOfWeek];
  const dayNum = String(target.getDate());
  const monthName = MONTH_NAMES[target.getMonth()];
  return {
    id: isoDate,
    dayShort,
    dayNum,
    monthYear: `${monthName} ${target.getFullYear()}`,
    fullDateLabel: `${dayShort}, ${dayNum} ${monthName}`,
    isoDate,
    daysFromNow,
    hoursFromNow: daysFromNow * 24,
  };
}

export function createInitialSeedBookings(
  referenceDate: Date = new Date(),
): WellnessBooking[] {
  const upcomingDates = buildUpcomingBookingDates(referenceDate, 5);
  const nextDate = upcomingDates[1] ?? upcomingDates[0];

  const pastDate = new Date(referenceDate);
  pastDate.setDate(pastDate.getDate() - 12);
  const pastDayShort = DAY_NAMES[pastDate.getDay()];
  const pastMonth = MONTH_NAMES[pastDate.getMonth()];
  const pastLabel = `${pastDayShort}, ${pastDate.getDate()} ${pastMonth}`;
  const pastIso = `${pastDate.getFullYear()}-${String(pastDate.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(pastDate.getDate()).padStart(2, '0')}`;

  return [
    {
      id: 'RP-482910',
      serviceId: 'one-on-one',
      serviceTitle: 'Single Session',
      shortTitle: 'Single Session',
      durationMinutes: 50,
      sessionsCount: 1,
      counsellorId: 'dr-meera',
      counsellorName: 'Dr. Meera Kulkarni',
      counsellorInitials: 'MK',
      partnerName: 'Pratyaya Wellbeing',
      mode: 'online',
      dateLabel: nextDate.fullDateLabel,
      dayShort: nextDate.dayShort,
      isoDate: nextDate.isoDate,
      timeSlot: '13:00',
      daysFromNow: nextDate.daysFromNow,
      hoursUntilSession: Math.max(24, nextDate.daysFromNow * 24),
      sessionFee: 1100,
      pointsUsed: 0,
      amountPaid: 1100,
      paymentMethodLabel: 'UPI / card / net banking',
      status: 'upcoming',
      createdAt: new Date(referenceDate.getTime() - 86400000).toISOString(),
      calendarAdded: false,
    },
    {
      id: 'RP-390412',
      serviceId: 'career',
      serviceTitle: 'Career Counselling',
      shortTitle: 'Career',
      durationMinutes: 50,
      sessionsCount: 1,
      counsellorId: 'rohan-deshmukh',
      counsellorName: 'Rohan Deshmukh',
      counsellorInitials: 'RD',
      partnerName: 'Pratyaya Wellbeing',
      mode: 'online',
      dateLabel: pastLabel,
      dayShort: pastDayShort,
      isoDate: pastIso,
      timeSlot: '17:30',
      daysFromNow: -12,
      hoursUntilSession: 0,
      sessionFee: 1100,
      pointsUsed: 0,
      amountPaid: 1100,
      paymentMethodLabel: 'UPI / card / net banking',
      status: 'completed',
      createdAt: pastDate.toISOString(),
    },
  ];
}

export function createInitialSeedRefunds(): WellnessRefund[] {
  return [
    {
      id: 'RF-204811',
      bookingId: 'RP-318054',
      serviceTitle: 'Single Session',
      counsellorName: 'Dr. Meera Kulkarni',
      refundAmount: 1100,
      pointsRestored: 0,
      requestedDateLabel: '24 Nov',
      expectedTimeline: 'Settled to original UPI method',
      status: 'Refunded',
      reason: 'Cancelled 36 hours before session',
    },
  ];
}
