// ProfileScreen.tsx
// Route:  Profile (HomeStackParamList)
// API:    GET /v1/auth/user-info  (via getAuthHeaders)
// Deps:   useAuth, useAppTheme, LogoutConfirmationModal, rs, fs

import appI18n from '../../../i18n';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getAppLocale } from '../../../i18n/format';
import { Svg, Path } from 'react-native-svg';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, ActivityIndicator, Alert, Animated, Easing, Modal, Platform, Linking, PermissionsAndroid, Switch,
  TextInput, KeyboardAvoidingView,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../navigation/types';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuth } from '../../common/auth/context/AuthContext';
import { useAppTheme } from '../../../theme/ThemeContext';
import { getStoredUserName, deleteCustomer, getAuthHeaders, updateProfile } from '../../common/auth/api/AuthAPI';
import { LogoutConfirmationModal } from '../../common/auth/screens/LogoutConfirmationModal';
import { rs, fs } from '../../../utils/responsive';
import axios from 'axios';
import DeviceInfo from 'react-native-device-info';
import { API_BASE_URL } from '../../../config/apiConfig';
import { fetchGmcDetails } from '../../inssurance/services/inssuranceApi';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import Share from 'react-native-share';
import { useBottomTabsInset } from '../../../bottombar/BottomTabsInsetContext';

type Nav = NativeStackNavigationProp<HomeStackParamList>;

export type ProfileContext = 'dashboard' | 'ecommerce' | 'services' | 'bbps' | 'bus';

const findRootNavigation = (navigation: any): NativeStackNavigationProp<RootStackParamList> => {
  let current = navigation;
  let parent = current?.getParent?.();

  while (parent) {
    current = parent;
    parent = current.getParent?.();
  }

  return current;
};

// ── Types ─────────────────────────────────────────────────────────────────────
interface Company {
  name: string;
  logo: string;
}

interface EmployeeInfo {
  dateOfJoining: string;   // shown — formatted
  role: string;            // shown — present in response
  date_of_birth: string;   // HIDDEN — personal/sensitive
  department: string;      // shown
}

interface Address {
  addressId: number; type: string; line1: string; line2: string;
  city: string; state: string; country: string; zipcode: string; landmark: string;
}

interface StepsData {
  steps: number; goal_steps: number; progress_percent: number;
}

interface UserInfo {
  userId: number;
  name: string;
  email: string;
  phone: string;
  rewardPoints: number;
  company: Company;
  employeeInfo: EmployeeInfo;
  defaultAddress: Address;
  steps: StepsData;
  thought: string;         // HIDDEN — not rendered
    userImage: string;
created_at: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const formatPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  return phone;
};

const formatDate = (dateStr: string): string => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(getAppLocale(), { day: 'numeric', month: 'long', year: 'numeric' });
  } catch { return dateStr; }
};

const CardPattern: React.FC = () => {
  const lines: React.ReactNode[] = [];
  const spacing = 28;
  const height = 280;
  const strokeColor = "rgba(255, 255, 255, 0.16)";
  const strokeWidth = 0.6;

  // Diagonal 1: Down and right
  for (let i = -15; i < 25; i++) {
    lines.push(
      <Path
        key={`d1-${i}`}
        d={`M ${i * spacing} -20 L ${(i * spacing) + height} ${height}`}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />
    );
  }

  // Diagonal 2: Up and right
  for (let i = -15; i < 25; i++) {
    lines.push(
      <Path
        key={`d2-${i}`}
        d={`M ${i * spacing} ${height} L ${(i * spacing) + height} -20`}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />
    );
  }

  // Vertical lines
  for (let i = -5; i < 30; i++) {
    lines.push(
      <Path
        key={`v-${i}`}
        d={`M ${i * (spacing / 2)} -20 L ${i * (spacing / 2)} ${height}`}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />
    );
  }

  return (
    <Svg style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {lines}
    </Svg>
  );
};

// ── Component ─────────────────────────────────────────────────────────────────
const ProfileScreen: React.FC = () => {
  const { t: translateUi } = useTranslation('common');
  const { t } = useTranslation('language');
  const navigation = useNavigation<Nav>();
  const route = useRoute<any>();
  const rootNavigation = findRootNavigation(navigation);
  const { isDark: appIsDark, theme: appTheme, toggleTheme } = useAppTheme();
  const profileContext: ProfileContext = route.params?.context ?? 'dashboard';
  const isDark = appIsDark;
  const theme = appTheme;
  const detailsTheme = {
    ...theme,
    card: isDark ? '#181818' : '#FFFFFF',
    text: isDark ? '#FFFFFF' : '#111111',
    secondaryText: isDark ? '#BDBDBD' : '#666666',
    border: isDark ? '#444444' : '#DDDDDD',
  };
  const { isAuthenticated, user: authUser, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const tabBarInset = useBottomTabsInset();

  const [userInfo, setUserInfo]         = useState<UserInfo | null>(null);
  const [gmcDetails, setGmcDetails]     = useState<any | null>(null);
  const [displayName, setDisplayName]   = useState('User');
  const [avatarUri, setAvatarUri]         = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [loading, setLoading]             = useState(true);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [logoutLoading, setLogoutLoading]           = useState(false);
  const [deleteLoading, setDeleteLoading]           = useState(false);
  const [deletionScheduled, setDeletionScheduled] = useState<{
    deadline: string;
    gracePeriodDays: number;
  } | null>(null);
  const [deletionExitLoading, setDeletionExitLoading] = useState(false);
  const [visitCardQr, setVisitCardQr] = useState<string | null>(null);
  const [visitCardHeaders, setVisitCardHeaders] = useState<Record<string, string>>({});
  const [, setVisitCardLoading] = useState(false);
  const [visitCardRequested, setVisitCardRequested] = useState(false);
  const [visitCardModalVisible, setVisitCardModalVisible] = useState(false);
  const [mediclaimCardModalVisible, setMediclaimCardModalVisible] = useState(false);
  const [visitCardExporting, setVisitCardExporting] = useState(false);
  const [visitCardActionsHidden, setVisitCardActionsHidden] = useState(false);
  const visitCardCaptureRef = useRef<ViewShotRef>(null);
  const cardFlipAnimation = useRef(new Animated.Value(0)).current;

  const [detailsVisible, setDetailsVisible] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [phoneDraft, setPhoneDraft] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const openDetails = (edit = false) => {
    setPhoneDraft(userInfo?.phone ?? '');
    setEditingProfile(edit);
    setDetailsVisible(true);
  };
  const saveProfile = async () => {
    if (savingProfile) return;
    if (!/^\+?[\d\s()-]{7,20}$/.test(phoneDraft.trim())) {
      Alert.alert(translateUi('profile:profileDetails'), translateUi('profile:validPhone'));
      return;
    }
    setSavingProfile(true);
    try {
      const data = new FormData();
      data.append('phone', phoneDraft.trim());
      const result = await updateProfile(data);
      if (!result?.success) throw new Error(result?.message || translateUi('profile:saveError'));
      await loadUser();
      setDetailsVisible(false);
    } catch (error) {
      Alert.alert(translateUi('common:failed'), error instanceof Error ? error.message : translateUi('profile:saveError'));
    } finally {
      setSavingProfile(false);
    }
  };

  const topPadding =
    (insets.top > 0 ? insets.top : Platform.OS === 'android' ? 24 : 50) + 8;

  // ── Fetch user info ──────────────────────────────────────────────────────
  const loadUser = useCallback(async () => {
    if (!isAuthenticated) { setDisplayName('Guest'); setLoading(false); return; }
    try {
      // Seed name from cache while API loads
      if (authUser?.name) setDisplayName(String(authUser.name));
      else {
        const stored = await getStoredUserName();
        if (stored) setDisplayName(stored);
      }

      const headers = await getAuthHeaders();
      if (!headers.Authorization) return;

      const [res, gmcRes] = await Promise.all([
        axios.get<{ success: boolean; data: UserInfo }>(
          `${API_BASE_URL}/v1/auth/user-info`,
          { headers }
        ),
        fetchGmcDetails().catch(() => ({ success: false, data: null }))
      ]);

      console.log('[Profile Debug] User Info API response:', res.data);
      console.log('[Profile Debug] GMC API response:', gmcRes);

      if (res.data?.success) {
        setUserInfo(res.data.data);
        setDisplayName(res.data.data.name);
      }
      if (gmcRes?.success) {
        setGmcDetails(gmcRes.data);
      }
    } catch {
      const fallback = await getStoredUserName();
      setDisplayName(fallback || 'User');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authUser]);

  useEffect(() => { loadUser(); }, [loadUser]);
  useFocusEffect(useCallback(() => { loadUser(); }, [loadUser]));

  // ── Fetch orders ─────────────────────────────────────────────────────────
  // ── Image picker + upload ────────────────────────────────────────────────
  const handlePickImage = useCallback(() => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.8 }, async res => {
      const asset = res.assets?.[0];
      if (!asset?.uri) return;

      setAvatarUri(asset.uri);           // optimistic preview
      setImageUploading(true);
      try {
        const formData = new FormData();
        formData.append('user_image', {
          uri: asset.uri,
          type: asset.type ?? 'image/jpeg',
          name: asset.fileName ?? 'profile.jpg',
        } as any);

        const result = await updateProfile(formData);
        if (result?.data?.user_image) {
          setUserInfo(prev =>
            prev ? { ...prev, userImage: result.data.user_image } : prev
          );
        }
      } catch {
        setAvatarUri(null);
        Alert.alert(appI18n.t('profile:photoUploadFailed'), appI18n.t('profile:photoUpdateError'));
      } finally {
        setImageUploading(false);
      }
    });
  }, []);

  // ── Logout ───────────────────────────────────────────────────────────────
  const handleLogoutConfirm = useCallback(async () => {
    try {
      setLogoutLoading(true);
      await logout();
    } finally {
      setLogoutModalVisible(false);
      rootNavigation?.reset({ index: 0, routes: [{ name: 'Auth' }] });
    }
  }, [logout, rootNavigation]);

  // ── Delete account ───────────────────────────────────────────────────────
  const handleDeleteAccount = useCallback(() => {
    setDeleteModalVisible(true);
  }, []);

  const handleDeleteAccountConfirm = useCallback(async () => {
    try {
      setDeleteLoading(true);
      const res = await deleteCustomer();
      if (res?.success) {
        const gracePeriodDays = res?.data?.gracePeriodDays ?? 30;
        const deletionDeadline = res?.data?.permanentDeletionAt
          ? `on ${new Date(res.data.permanentDeletionAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}`
          : `after ${gracePeriodDays} days`;

        setDeleteModalVisible(false);
        setDeletionScheduled({
          deadline: deletionDeadline,
          gracePeriodDays,
        });
      } else {
        Alert.alert(appI18n.t('common:failed'), 'Could not delete account. Please try again.');
      }
    } catch {
      Alert.alert(appI18n.t('common:failed'), 'Could not delete account. Please try again.');
    } finally {
      setDeleteLoading(false);
    }
  }, []);

  const handleDeletionScheduledAcknowledge = useCallback(async () => {
    try {
      setDeletionExitLoading(true);
      await logout();
    } finally {
      setDeletionScheduled(null);
      setDeletionExitLoading(false);
      rootNavigation?.reset({ index: 0, routes: [{ name: 'Auth' }] });
    }
  }, [logout, rootNavigation]);

  // ── Rate us ───────────────────────────────────────────────────────────────
  const handleRateUs = useCallback(async () => {
    try {
      await Linking.openURL('market://details?id=com.rewardsplanners');
    } catch {
      await Linking.openURL(
        'https://play.google.com/store/apps/details?id=com.rewardsplanners'
      );
    }
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  const loadVisitCardQr = useCallback(async (): Promise<string | null> => {
    if (visitCardQr) return visitCardQr;
    try {
      setVisitCardLoading(true);
      const headers = await getAuthHeaders();
      if (!headers.Authorization) throw new Error('Please sign in again to view your visiting card.');
      const qrUri = `${API_BASE_URL}/v1/auth/visit-card/qr`;
      setVisitCardHeaders(headers as Record<string, string>);
      setVisitCardQr(qrUri);
      return qrUri;
    } catch (error: any) {
      Alert.alert(appI18n.t('profile:visitingCardUnavailable'), error?.message || 'Could not load your QR code. Please try again.');
      return null;
    } finally {
      setVisitCardLoading(false);
    }
  }, [visitCardQr]);

  const captureVisitCard = useCallback(async () => {
    if (!visitCardCaptureRef.current) throw new Error('The visiting card is not ready yet.');
    setVisitCardActionsHidden(true);
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    try { return await visitCardCaptureRef.current.capture(); }
    finally { setVisitCardActionsHidden(false); }
  }, []);

  const handleDownloadVisitCard = useCallback(async () => {
    try {
      setVisitCardExporting(true);
      if (Platform.OS === 'android' && Number(Platform.Version) <= 28) {
        const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
        if (result !== PermissionsAndroid.RESULTS.GRANTED) return;
      }
      const uri = await captureVisitCard();
      await CameraRoll.save(uri, { type: 'photo', album: Platform.OS === 'android' ? 'Reward Planners' : undefined });
      Alert.alert(appI18n.t('profile:cardSaved'), appI18n.t('profile:cardSavedToPhotos'));
    } catch (error: any) {
      Alert.alert(appI18n.t('profile:saveCardFailed'), error?.message || 'Please try again.');
    } finally { setVisitCardExporting(false); }
  }, [captureVisitCard]);

  const handleShareVisitCard = useCallback(async () => {
    try {
      setVisitCardExporting(true);
      const uri = await captureVisitCard();
      await Share.open({
        title: `${displayName}'s visiting card`,
        message: [displayName, userInfo?.employeeInfo?.role, userInfo?.company?.name, userInfo?.phone, userInfo?.email].filter(Boolean).join('\n'),
        url: uri,
        type: 'image/jpeg',
        failOnCancel: false,
      });
    } catch (error: any) {
      Alert.alert(appI18n.t('profile:shareCardFailed'), error?.message || 'Please try again.');
    } finally { setVisitCardExporting(false); }
  }, [captureVisitCard, displayName, userInfo]);

  const handleOpenVisitCard = useCallback(() => {
    cardFlipAnimation.setValue(0);
    setVisitCardModalVisible(true);
  }, [cardFlipAnimation]);

  const handleVisitCardModalShown = useCallback(() => {
    Animated.timing(cardFlipAnimation, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [cardFlipAnimation]);

  useEffect(() => {
    if (!loading && isAuthenticated && !visitCardRequested) {
      setVisitCardRequested(true);
      loadVisitCardQr();
    }
  }, [isAuthenticated, loadVisitCardQr, loading, visitCardRequested]);

  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  const emp = userInfo?.employeeInfo;

  const address = userInfo?.defaultAddress;
  const addressText = [address?.line1, address?.line2, address?.city].filter(Boolean).join(', ');
  const openOrders = () => {
    if (profileContext === 'dashboard') rootNavigation.navigate('App', { screen: 'MyOrder' });
    else if (profileContext === 'bus') navigation.navigate('BusOrdersScreen' as any);
    else navigation.navigate((profileContext === 'bbps' ? 'OrderHistory' : 'MyOrder') as any);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={[styles.profileHeader, { paddingTop: topPadding }]}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={translateUi('common:back')} style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{translateUi('profile:myProfile')}</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.profileContent, { paddingBottom: Math.max(insets.bottom, tabBarInset) + rs(24) }]}>
        <View style={[styles.menuGroup, styles.identityCard, cardColor(isDark, theme)]}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={translateUi('profile:profilePicture')} onPress={handlePickImage} disabled={imageUploading} style={[styles.profileAvatar, { borderColor: theme.secondaryText }]}>
            {(avatarUri || userInfo?.userImage) ? <Image source={{ uri: (avatarUri || userInfo?.userImage)! }} style={styles.avatarImg} /> : <MaterialCommunityIcons name="account-outline" size={36} color={theme.text} />}
            {imageUploading && <View style={styles.avatarUploadOverlay}><ActivityIndicator color="#FFFFFF" /></View>}
          </TouchableOpacity>
          <View style={styles.flex1}>
            <Text style={[styles.greeting, { color: theme.text }]}>{translateUi('profile:hello')}, <Text style={styles.nameBold}>{displayName}</Text></Text>
            <View style={styles.addressLine}>
              <MaterialCommunityIcons name="map-marker-outline" size={18} color={theme.text} />
              <Text numberOfLines={2} style={[styles.addressCopy, { color: theme.text }]}>{addressText || translateUi('profile:addAddress')}</Text>
            </View>
            <TouchableOpacity accessibilityRole="button" onPress={() => openDetails(true)} style={styles.editAction}>
              <Text style={[styles.menuText, { color: theme.text }]}>{translateUi('common:edit')}</Text>
              <MaterialCommunityIcons name="pencil-outline" size={18} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.cardTiles}>
          <TouchableOpacity accessibilityRole="button" style={[styles.cardTile, cardColor(isDark, theme)]} onPress={handleOpenVisitCard}>
            <Image source={require('../../../assets/profile/visiting_card.png')} style={styles.cardTileImage} resizeMode="contain" />
            <Text style={[styles.menuText, { color: theme.text }]}>{translateUi('profile:visitingCard')}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={[styles.cardTile, cardColor(isDark, theme)]} onPress={() => gmcDetails ? setMediclaimCardModalVisible(true) : Alert.alert(translateUi('profile:mediclaimCard'), translateUi('profile:noMediclaim'))}>
            <Image source={require('../../../assets/profile/mediclaim.png')} style={styles.cardTileImage} resizeMode="contain" />
            <Text style={[styles.menuText, { color: theme.text }]}>{translateUi('profile:mediclaimCard')}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.menuGroup, cardColor(isDark, theme)]}>
          <DarkModeRow isDark={isDark} theme={theme} onToggle={toggleTheme} />
          <AccountRow icon="book-open-page-variant-outline" label={translateUi('profile:yourNotes')} isDark={isDark} theme={theme} last={!(profileContext === 'dashboard' && gmcDetails)} onPress={() => rootNavigation.navigate('App', { screen: 'TodoList' })} />
          {profileContext === 'dashboard' && gmcDetails ? (
            <AccountRow icon="hand-heart-outline" label={translateUi('profile:mediclaim')} isDark={isDark} theme={theme} last onPress={() => rootNavigation.navigate('App', { screen: 'InssuranceStack' })} />
          ) : null}
        </View>
        <View style={[styles.menuGroup, cardColor(isDark, theme)]}>
          <AccountRow icon="account-outline" label={translateUi('profile:profileDetails')} isDark={isDark} theme={theme} onPress={() => openDetails()} />
          <AccountRow icon="home-outline" label={translateUi('profile:myAddress')} isDark={isDark} theme={theme} last={profileContext === 'dashboard'} onPress={() => navigation.navigate('AddressSelect', { manageOnly: true } as any)} />
          {profileContext !== 'dashboard' && (
            <AccountRow icon="package-variant-closed" label={translateUi('common:myOrders')} isDark={isDark} theme={theme} last onPress={openOrders} />
          )}
        </View>
        <View style={[styles.menuGroup, cardColor(isDark, theme)]}>
          <AccountRow icon="translate" label={t('language:title')} isDark={isDark} theme={theme} onPress={() => rootNavigation.navigate('App', { screen: 'AppLanguage' })} />
          <AccountRow icon="file-document-edit-outline" label={translateUi('common:terms')} isDark={isDark} theme={theme} onPress={() => navigation.navigate('TermsAndConditions' as any)} />
          <AccountRow icon="lock-outline" label={translateUi('common:privacyPolicy')} isDark={isDark} theme={theme} onPress={() => navigation.navigate('PrivacyPolicy' as any)} />
          <AccountRow icon="star-outline" label={translateUi('common:rateUs')} isDark={isDark} theme={theme} onPress={handleRateUs} />
          <AccountRow icon="headset" label={translateUi('common:helpAndSupport')} isDark={isDark} theme={theme} last onPress={() => navigation.navigate('HelpForm' as any, { context: profileContext === 'bus' ? 'dashboard' : profileContext })} />
        </View>
        <View style={[styles.menuGroup, cardColor(isDark, theme)]}>
          <AccountRow icon="logout" label={translateUi('common:logout')} isDark={isDark} theme={theme} danger onPress={() => setLogoutModalVisible(true)} />
          <AccountRow icon="trash-can-outline" label={translateUi('common:deleteAccount')} isDark={isDark} theme={theme} danger last onPress={handleDeleteAccount} />
        </View>
        <Text style={[styles.versionText, { color: theme.text }]}>{translateUi('profile:appVersion', { version: DeviceInfo.getVersion(), build: DeviceInfo.getBuildNumber() })}</Text>
      </ScrollView>

      <Modal visible={detailsVisible} transparent animationType="slide" onRequestClose={() => !savingProfile && setDetailsVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.detailsBackdrop}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={translateUi('common:close')} disabled={savingProfile} activeOpacity={1} style={styles.detailsDismiss} onPress={() => setDetailsVisible(false)} />
          <View style={[styles.detailsSheet, { backgroundColor: detailsTheme.card, paddingBottom: Math.max(insets.bottom, 28) }]}>
            <View style={styles.detailsHeader}>
              <Text style={[styles.detailsTitle, { color: detailsTheme.text }]}>{translateUi('profile:profileDetails')}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={translateUi('common:close')} disabled={savingProfile} style={styles.backButton} onPress={() => setDetailsVisible(false)}><MaterialCommunityIcons name="close" size={24} color={detailsTheme.text} /></TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <InfoTableRow icon="account-outline" label={translateUi('common:name')} value={displayName} isDark={isDark} theme={detailsTheme} />
              <InfoTableRow icon="email-outline" label={translateUi('common:email')} value={userInfo?.email || '-'} isDark={isDark} theme={detailsTheme} />
              {editingProfile ? <View style={styles.phoneField}>
                <View style={[styles.phoneInputWrap, { borderColor: detailsTheme.text }]}>
                  <Text style={[styles.phoneInputLabel, { color: detailsTheme.secondaryText, backgroundColor: detailsTheme.card }]}>{translateUi('common:phone')}</Text>
                  <TextInput accessibilityLabel={translateUi('common:phone')} value={phoneDraft} onChangeText={setPhoneDraft} editable={!savingProfile} keyboardType="phone-pad" selectionColor={detailsTheme.text} style={[styles.phoneInput, { color: detailsTheme.text }]} />
                </View>
                <Text style={[styles.editHint, { color: detailsTheme.secondaryText }]}>{translateUi('profile:managedDetails')}</Text>
              </View> : <InfoTableRow icon="phone-outline" label={translateUi('common:phone')} value={formatPhone(userInfo?.phone || '')} isDark={isDark} theme={detailsTheme} />}
              {emp?.role ? <InfoTableRow icon="briefcase-outline" label={translateUi('profile:role')} value={emp.role} isDark={isDark} theme={detailsTheme} /> : null}
              {emp?.department ? <InfoTableRow icon="domain" label={translateUi('profile:department')} value={emp.department} isDark={isDark} theme={detailsTheme} /> : null}
              {emp?.dateOfJoining ? <InfoTableRow icon="calendar-outline" label={translateUi('profile:joined')} value={formatDate(emp.dateOfJoining)} isDark={isDark} theme={detailsTheme} last /> : null}
              <View style={styles.detailsButtons}>
                <TouchableOpacity accessibilityRole="button" disabled={savingProfile} style={[styles.saveProfileButton, styles.cancelProfileButton, { borderColor: detailsTheme.text }]} onPress={() => setDetailsVisible(false)}>
                  <Text style={[styles.detailsButtonText, { color: detailsTheme.text }]}>{translateUi('common:cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" disabled={savingProfile} style={[styles.saveProfileButton, { backgroundColor: detailsTheme.text }]} onPress={editingProfile ? saveProfile : () => setEditingProfile(true)}>
                  {savingProfile ? <ActivityIndicator color={detailsTheme.card} /> : <Text style={[styles.detailsButtonText, { color: detailsTheme.card }]}>{translateUi(editingProfile ? 'common:save' : 'common:edit')}</Text>}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={mediclaimCardModalVisible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setMediclaimCardModalVisible(false)}>
        <View style={styles.mediclaimModalBackdrop}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setMediclaimCardModalVisible(false)} accessibilityLabel={translateUi('profile:closeMediclaim')} />
          <View style={styles.mediclaimModalContent}>
            <View style={styles.mediclaimModalHeader}>
              <Text style={styles.mediclaimModalTitle}>{translateUi('profile:mediclaimCard')}</Text>
              <TouchableOpacity style={styles.mediclaimModalClose} onPress={() => setMediclaimCardModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <LinearGradient colors={['#009AC7', '#007CA5', '#005B7F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mediclaimPreviewCard}>
              <CardPattern />
              <View style={styles.pbCardUpperContent}>
                <View style={styles.pbCardHeader}>
                  <View style={styles.pbLogoRow}>
                    <Text style={styles.pbLogoText}>policybazaar</Text>
                    <View style={styles.pbDotComBox}><Text style={styles.pbDotComText}>.com</Text></View>
                  </View>
                  <View style={styles.pbActiveBadge}>
                    <View style={styles.pbActiveIconCircle}><MaterialCommunityIcons name="check" size={8} color="#10B981" /></View>
                    <Text style={styles.pbActiveText}>{translateUi('insurance:activePolicy')}</Text>
                  </View>
                </View>
                <View style={styles.pbCardMiddle}>
                  <View style={styles.pbMiddleLeft}>
                    <Text style={styles.pbNameText}>{gmcDetails?.name || displayName}</Text>
                    <Text style={styles.pbInsurerText}>{gmcDetails?.policy_company_name || 'Care Health Insurance'}</Text>
                    <Text style={styles.pbPolicyLabel}>{translateUi('insurance:policyNo')}</Text>
                    <Text style={styles.pbPolicyNoText}>{gmcDetails?.policy_number || 'N/A'}</Text>
                  </View>
                  <View style={styles.pbMiddleRight}>
                    <View style={styles.pbOrbOuterRing}><View style={styles.pbOrbInnerRing}><View style={styles.pbShieldIconBox}><MaterialCommunityIcons name="shield" size={26} color="#FFFFFF" /></View></View></View>
                  </View>
                </View>
              </View>
              <View style={styles.pbBottomPanel}>
                <View style={styles.pbBottomCol}><MaterialCommunityIcons name="card-account-details-outline" size={14} color="#005B7F" /><View style={styles.mediclaimFieldCopy}><Text style={styles.pbBottomLabel}>{translateUi('common:memberId')}</Text><Text style={styles.pbBottomVal}>{gmcDetails?.member_id || '—'}</Text></View></View>
                <View style={styles.pbVerticalLine} />
                <View style={styles.pbBottomCol}><MaterialCommunityIcons name="calendar-clock" size={14} color="#005B7F" /><View style={styles.mediclaimFieldCopy}><Text style={styles.pbBottomLabel}>{translateUi('common:validTill')}</Text><Text style={styles.pbBottomVal}>{gmcDetails?.valid_till || '—'}</Text></View></View>
                <View style={styles.pbVerticalLine} />
                <View style={styles.pbBottomCol}><MaterialCommunityIcons name="shield-check-outline" size={14} color="#EA580C" /><View style={styles.mediclaimFieldCopy}><Text style={styles.pbBottomLabel}>{translateUi('common:policyType')}</Text><Text style={styles.pbBottomVal} numberOfLines={1}>{gmcDetails?.policy_type || 'Group Card'}</Text></View></View>
              </View>
            </LinearGradient>
          </View>
        </View>
      </Modal>

      <Modal visible={visitCardModalVisible} transparent animationType="fade" statusBarTranslucent onShow={handleVisitCardModalShown} onRequestClose={() => setVisitCardModalVisible(false)}>
        <View style={styles.cardModalBackdrop}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setVisitCardModalVisible(false)} accessibilityLabel={translateUi('profile:closeVisiting')} />
          <View style={[styles.cardModalSheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <View style={styles.cardModalHandle} />
            <View style={styles.cardModalHeader}>
              <Text style={styles.visitingCardTitle}>{translateUi('profile:visitingCard')}</Text>
              <TouchableOpacity style={styles.cardModalClose} onPress={() => setVisitCardModalVisible(false)}>
                <MaterialCommunityIcons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <Animated.View style={[styles.businessCardFlipWrap, { transform: [{ perspective: 1000 }, { rotateY: cardFlipAnimation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.visitingCardScroll}>
              <ViewShot ref={visitCardCaptureRef} options={{ format: 'jpg', quality: 0.95, result: 'tmpfile', fileName: 'reward-planners-visiting-card' }} style={styles.businessCardCapture}>
                <LinearGradient colors={['#2A2A2E', '#111113', '#000000']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.businessCard} collapsable={false}>
                  <View style={styles.businessTopRow}>
                    {userInfo?.company?.logo ? <Image source={{ uri: userInfo.company.logo }} style={styles.businessCompanyLogo} resizeMode="contain" /> : <MaterialCommunityIcons name="office-building-outline" size={26} color="#FFFFFF" />}
                    <Text style={styles.businessTag}>{translateUi('profile:visitingCard').toUpperCase()}</Text>
                  </View>

                  <View style={styles.businessIdentity}>
                    <View style={styles.businessAvatar}>
                      {(avatarUri || userInfo?.userImage) ? <Image source={{ uri: (avatarUri || userInfo?.userImage)! }} style={styles.businessAvatarImage} /> : <Text style={styles.businessInitial}>{displayName.trim().charAt(0).toUpperCase() || 'U'}</Text>}
                    </View>
                    <View style={styles.businessIdentityText}>
                      <Text style={styles.businessName} numberOfLines={2}>{displayName}</Text>
                      {emp?.role ? <Text style={styles.businessRole} numberOfLines={1}>{emp.role}</Text> : null}
                      {userInfo?.company?.name ? <Text style={styles.businessCompany} numberOfLines={1}>{userInfo.company.name}</Text> : null}
                    </View>
                  </View>

                  <View style={styles.businessContacts}>
                    {userInfo?.phone ? <BusinessContact icon="phone-outline" value={formatPhone(userInfo.phone)} /> : null}
                    {userInfo?.email ? <BusinessContact icon="email-outline" value={userInfo.email} /> : null}
                  </View>

                  <View style={styles.businessQrCard}>
                    <View style={styles.businessQrBox}>
                      {visitCardQr ? <Image source={{ uri: visitCardQr, headers: visitCardHeaders }} style={styles.businessQr} resizeMode="contain" /> : <ActivityIndicator color="#292929" />}
                    </View>
                    <View style={styles.businessQrCopy}>
                      <Text style={styles.businessQrTitle}>{translateUi('profile:scanContact')}</Text>
                      <Text style={styles.businessQrHint}>Point a camera at the code to save my details.</Text>
                    </View>
                  </View>

                  <View style={[styles.businessCardActions, visitCardActionsHidden && styles.businessCardActionsHidden]}>
                    <TouchableOpacity style={styles.businessDownloadButton} onPress={handleDownloadVisitCard} disabled={visitCardExporting}>
                      {visitCardExporting ? <ActivityIndicator size="small" color="#FFFFFF" /> : <MaterialCommunityIcons name="download-outline" size={17} color="#FFFFFF" />}
                      <Text style={styles.businessShareText}>{translateUi('common:download')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.businessShareButton} onPress={handleShareVisitCard} disabled={visitCardExporting}>
                      <MaterialCommunityIcons name="share-variant-outline" size={17} color="#111111" />
                      <Text style={[styles.businessShareText, styles.businessShareTextDark]}>{translateUi('common:share')}</Text>
                    </TouchableOpacity>
                  </View>
                </LinearGradient>
              </ViewShot>
              </ScrollView>
            </Animated.View>
          </View>
        </View>
      </Modal>

      <LogoutConfirmationModal
        visible={logoutModalVisible}
        isLoading={logoutLoading}
        isDark={isDark}
        onConfirm={handleLogoutConfirm}
        onCancel={() => setLogoutModalVisible(false)}
      />
      <LogoutConfirmationModal
        visible={deleteModalVisible}
        isLoading={deleteLoading}
        isDark={isDark}
        danger
        icon="delete-outline"
        title={translateUi('common:deleteAccount')}
        description={translateUi('profile:askDelete')}
        subText="Your account and data will be retained for 30 days. Logging in during this period will restore your account."
        confirmText="Schedule Deletion"
        loadingText="Scheduling..."
        onConfirm={handleDeleteAccountConfirm}
        onCancel={() => setDeleteModalVisible(false)}
      />
      <LogoutConfirmationModal
        visible={deletionScheduled !== null}
        isLoading={deletionExitLoading}
        isDark={isDark}
        icon="calendar-check-outline"
        title={translateUi('profile:deletionScheduled')}
        description={`Your account will be permanently deleted ${deletionScheduled?.deadline ?? 'after 30 days'}.`}
        subText={`Changed your mind? Log in again within ${deletionScheduled?.gracePeriodDays ?? 30} days to restore your account and all retained data.`}
        confirmText="Got It"
        loadingText="Signing out..."
        showCancel={false}
        onConfirm={handleDeletionScheduledAcknowledge}
        onCancel={handleDeletionScheduledAcknowledge}
      />
    </View>
  );
};

// ── Sub-components ────────────────────────────────────────────────────────────

const BusinessContact = ({ icon, value }: { icon: string; value: string }) => (
  <View style={styles.businessContactRow}>
    <View style={styles.businessContactIcon}>
      <MaterialCommunityIcons name={icon} size={16} color="#FFFFFF" />
    </View>
    <Text style={styles.businessContactText}>{value}</Text>
  </View>
);

interface InfoTableRowProps {
  icon: string;
  label: string;
  value: string;
  isDark: boolean;
  theme: any;
  badge?: string;
  last?: boolean;
}
const InfoTableRow: React.FC<InfoTableRowProps> = ({
  icon, label, value, isDark, theme, badge, last,
}) => (
  <View style={[styles.infoTableRow, !last && {
    borderBottomWidth: 0.5,
    borderBottomColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.07)',
  }]}>
    <View style={styles.infoTableLabelCol}>
      <View style={[styles.infoTableIcon, { borderColor: theme.border }]}>
        <MaterialCommunityIcons name={icon} size={17} color={theme.text} />
      </View>
      <Text style={[styles.infoTableLabel, { color: theme.secondaryText }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
    <View style={styles.infoTableValueCol}>
      <Text style={[styles.infoTableValue, { color: theme.text }]} numberOfLines={2}>
        {value || '-'}
      </Text>
      {badge ? (
        <View style={styles.badgePurple}>
          <Text style={styles.badgePurpleText}>{badge}</Text>
        </View>
      ) : null}
    </View>
  </View>
);

interface AccountRowProps {
  icon: string; label: string; sub?: string;
  isDark: boolean; theme: any;
  danger?: boolean; last?: boolean; onPress?: () => void;
}
const AccountRow: React.FC<AccountRowProps> = ({
  icon, label, sub, isDark, theme, danger, last, onPress,
}) => (
  <TouchableOpacity
    style={[styles.mrow, !last && {
      borderBottomWidth: 0.5,
      borderBottomColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.07)',
    }]}
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="button"
  >
    <View style={[styles.micon, { borderColor: theme.border }]}>
      <MaterialCommunityIcons name={icon} size={21} color={danger ? '#FF2424' : theme.text} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={[styles.rowVal, { color: danger ? '#EF4444' : theme.text }]}>{label}</Text>
      {sub ? <Text style={[styles.rowLbl, { color: theme.secondaryText }]}>{sub}</Text> : null}
    </View>
    {!danger && (
      <MaterialCommunityIcons name="chevron-right" size={18} color={theme.text} />
    )}
  </TouchableOpacity>
);

const DarkModeRow: React.FC<{ isDark: boolean; theme: any; onToggle: () => void }> = ({
  isDark, theme, onToggle,
}) => (
  <View style={[styles.mrow, {
    borderBottomWidth: 0.5,
    borderBottomColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.07)',
  }]}>
    <View style={[styles.micon, { borderColor: theme.border }]}>
      <MaterialCommunityIcons
        name={isDark ? 'weather-night' : 'white-balance-sunny'}
        size={18}
        color={theme.text}
      />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={[styles.rowVal, { color: theme.text }]}>{appI18n.t('profile:darkMode')}</Text>

    </View>
    <Switch
      value={isDark}
      onValueChange={onToggle}
      thumbColor="#FFFFFF"
      trackColor={{ false: '#D4D4D4', true: '#000000' }}
      ios_backgroundColor="#D4D4D4"
    />
  </View>
);

// ── Style helpers ─────────────────────────────────────────────────────────────
const cardColor = (isDark: boolean, _theme: any) => ({
  backgroundColor: isDark ? '#1C1C20' : '#FFFFFF',
  borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)',
  shadowColor: '#000000',
});

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 14, gap: 8 },
  backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', flex: 1 },
  profileContent: { paddingHorizontal: 16, paddingTop: 12 },
  menuGroup: { borderRadius: 22, paddingHorizontal: 14, marginBottom: 26, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.14, shadowRadius: 9, elevation: 5 },
  identityCard: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 20 },
  profileAvatar: { width: 64, height: 64, borderRadius: 32, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  greeting: { fontSize: 15, lineHeight: 22, fontWeight: '500' },
  nameBold: { fontWeight: '700' },
  addressLine: { flexDirection: 'row', gap: 4, marginTop: 5 },
  addressCopy: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: '500' },
  editAction: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  menuText: { fontSize: 14, fontWeight: '600' },
  cardTiles: { flexDirection: 'row', gap: 16, marginBottom: 26 },
  cardTileImage: { width: 52, height: 52 },
  cardTile: { flex: 1, minHeight: 104, padding: 14, borderRadius: 22, justifyContent: 'space-between', gap: 16, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.14, shadowRadius: 9, elevation: 5 },
  versionText: { fontSize: 13, fontWeight: '500', textAlign: 'center', marginBottom: 16 },
  detailsBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  detailsDismiss: { flex: 1 },
  detailsSheet: { maxHeight: '85%', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  detailsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  detailsTitle: { flex: 1, fontSize: 17, fontWeight: '800' },
  phoneField: { paddingTop: 20, paddingBottom: 8, gap: 10 },
  phoneInputWrap: { borderWidth: 1.5, borderRadius: 14, height: 56, justifyContent: 'center', paddingHorizontal: 14 },
  phoneInputLabel: { position: 'absolute', top: -10, left: 12, paddingHorizontal: 4, fontSize: 12, fontWeight: '700' },
  phoneInput: { fontSize: 16, fontWeight: '700', padding: 0 },
  editHint: { fontSize: 12, lineHeight: 18 },
  detailsButtons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  saveProfileButton: { flex: 1, minHeight: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  cancelProfileButton: { borderWidth: 1.5 },
  detailsButtonText: { fontSize: 14, fontWeight: '800' },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatarImg:   { width: '100%', height: '100%' },
  avatarUploadOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 56, alignItems: 'center', justifyContent: 'center' },
  mediclaimModalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.88)', justifyContent: 'center', paddingHorizontal: rs(16) },
  mediclaimModalContent: { width: '100%' },
  mediclaimModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rs(12), paddingHorizontal: rs(4) },
  mediclaimModalTitle: { color: '#FFFFFF', fontSize: fs(18), fontWeight: '900' },
  mediclaimModalClose: { width: rs(38), height: rs(38), borderRadius: rs(19), alignItems: 'center', justifyContent: 'center', backgroundColor: '#27272A' },
  mediclaimPreviewCard: { width: '100%', aspectRatio: 1.58, borderRadius: rs(22), overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  mediclaimFieldCopy: { marginLeft: rs(4), flex: 1 },
  cardModalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.88)', justifyContent: 'flex-end' },
  cardModalSheet: { height: '90%', borderTopLeftRadius: rs(24), borderTopRightRadius: rs(24), paddingHorizontal: rs(16), paddingTop: rs(8), paddingBottom: rs(16), elevation: 20, backgroundColor: '#000000' },
  cardModalHandle: { width: rs(40), height: rs(4), borderRadius: rs(2), backgroundColor: '#71717A', opacity: 0.7, alignSelf: 'center', marginBottom: rs(8) },
  cardModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rs(14) },
  cardModalClose: { width: rs(36), height: rs(36), borderRadius: rs(18), alignItems: 'center', justifyContent: 'center', backgroundColor: '#18181B' },
  visitingCardTitle: { color: '#FFFFFF', fontSize: fs(17), fontWeight: '700' },
  visitingCardScroll: { paddingBottom: rs(8) },
  businessShareTextDark: { color: '#111111' },
  businessCardFlipWrap: { width: '100%', flex: 1, backfaceVisibility: 'hidden' },
  businessCardCapture: { width: '100%', borderRadius: rs(28), overflow: 'hidden', backgroundColor: '#000000' },
  businessCard: { width: '100%', borderRadius: rs(28), padding: rs(22), overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  businessTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rs(22) },
  businessTag: { color: 'rgba(255,255,255,0.5)', fontSize: fs(10.5), fontWeight: '800', letterSpacing: 1.6 },
  businessIdentity: { flexDirection: 'row', alignItems: 'center', gap: rs(14) },
  businessIdentityText: { flex: 1 },
  businessQrCard: { flexDirection: 'row', alignItems: 'center', gap: rs(14), marginTop: rs(18), padding: rs(12), borderRadius: rs(20), backgroundColor: 'rgba(255,255,255,0.08)' },
  businessQrCopy: { flex: 1 },
  businessQrTitle: { color: '#FFFFFF', fontSize: fs(14), fontWeight: '700' },
  businessQrHint: { color: '#A3A3A3', fontSize: fs(12), lineHeight: fs(17), marginTop: rs(3) },
  businessCardHeader: { alignItems: 'center', marginBottom: rs(20), paddingBottom: rs(16), borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#404040' },
  businessCompanyLogo: { width: rs(104), height: rs(36) },
  businessCardBody: { flex: 1, alignItems: 'center' },
  businessAvatar: { width: rs(76), height: rs(76), borderRadius: rs(24), borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#292929' },
  businessAvatarImage: { width: '100%', height: '100%' },
  businessInitial: { color: '#FFFFFF', fontSize: fs(32), fontWeight: '900' },
  businessName: { color: '#FFFFFF', fontSize: fs(21), fontWeight: '800', letterSpacing: -0.3 },
  businessRole: { color: '#E5E5E5', fontSize: fs(13), fontWeight: '600', marginTop: rs(4) },
  businessCompany: { color: '#A3A3A3', fontSize: fs(12.5), fontWeight: '500', marginTop: rs(3) },
  businessContacts: { width: '100%', gap: rs(10), marginTop: rs(20) },
  businessContactRow: { flexDirection: 'row', alignItems: 'center', gap: rs(10) },
  businessContactIcon: { width: rs(34), height: rs(34), borderRadius: rs(17), backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  businessContactText: { flex: 1, color: '#E5E5E5', fontSize: fs(13), fontWeight: '500', lineHeight: fs(19) },
  businessQrColumn: { alignItems: 'center', gap: rs(8), marginTop: rs(16) },
  businessQrBox: { width: rs(104), height: rs(104), padding: rs(7), borderRadius: rs(16), backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  businessQr: { width: '100%', height: '100%' },
  businessScanText: { color: '#A3A3A3', fontSize: fs(12), fontWeight: '600', textAlign: 'center' },
  businessCardActions: { width: '100%', flexDirection: 'row', gap: rs(10), marginTop: rs(16) },
  businessCardActionsHidden: { opacity: 0 },
  businessDownloadButton: { flex: 1, minHeight: rs(46), paddingHorizontal: rs(8), paddingVertical: rs(10), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rs(7), borderRadius: rs(99), backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  businessShareButton: { flex: 1, minHeight: rs(46), paddingHorizontal: rs(8), paddingVertical: rs(10), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rs(7), borderRadius: rs(99), backgroundColor: '#FFFFFF' },
  businessShareText: { color: '#FFFFFF', fontSize: fs(13), fontWeight: '700', flexShrink: 1, textAlign: 'center' },
  infoTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: rs(58),
    paddingHorizontal: rs(14),
    paddingVertical: rs(10),
    gap: rs(12),
  },
  infoTableLabelCol: {
    width: '38%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
  },
  infoTableIcon: {
    width: rs(26),
    height: rs(26),
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  infoTableLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
  },
  infoTableValueCol: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: rs(8),
  },
  infoTableValue: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: 0,
    textAlign: 'right',
  },
  mrow: { flexDirection: 'row', alignItems: 'center', minHeight: 66, paddingVertical: 14, gap: 16 },
  micon: { width: 32, height: 32, borderRadius: 5, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  rowLbl: { fontSize: fs(10), marginBottom: 2, fontWeight: '600' },
  rowVal: { fontSize: 14, fontWeight: '500', letterSpacing: 0 },

  // Badges
  badgePurple:     { backgroundColor: '#EEF2FF', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 3 },
  badgePurpleText: { fontSize: fs(10), fontWeight: '800', color: '#4338CA' },

  flex1:   { flex: 1 },
  pbCardUpperContent: {
    paddingHorizontal: rs(14),
    paddingTop: rs(14),
    flex: 1,
    justifyContent: 'center',
    marginBottom: rs(58),
  },
  pbCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: rs(8),
  },
  pbLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pbLogoText: {
    fontSize: fs(14),
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pbDotComBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: rs(8),
    paddingHorizontal: rs(4),
    paddingVertical: rs(1),
    marginLeft: rs(3),
  },
  pbDotComText: {
    fontSize: fs(8),
    fontWeight: '900',
    color: '#005b7f',
  },
  pbActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: rs(8),
    paddingVertical: rs(3),
    borderRadius: rs(12),
  },
  pbActiveIconCircle: {
    width: rs(12),
    height: rs(12),
    borderRadius: rs(6),
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: rs(4),
  },
  pbActiveText: {
    fontSize: fs(9),
    fontWeight: '800',
    color: '#047857',
  },
  pbCardMiddle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: rs(10),
  },
  pbMiddleLeft: {
    flex: 1.5,
  },
  pbNameText: {
    fontSize: fs(18),
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pbInsurerText: {
    fontSize: fs(12),
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: rs(2),
  },
  pbPolicyLabel: {
    fontSize: fs(8),
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '600',
    marginTop: rs(8),
    textTransform: 'uppercase',
  },
  pbPolicyNoText: {
    fontSize: fs(10.5),
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: rs(1),
  },
  pbMiddleRight: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  pbOrbOuterRing: {
    width: rs(70),
    height: rs(70),
    borderRadius: rs(35),
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pbOrbInnerRing: {
    width: rs(58),
    height: rs(58),
    borderRadius: rs(29),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  pbShieldIconBox: {
    width: rs(46),
    height: rs(46),
    borderRadius: rs(23),
    backgroundColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  pbBottomPanel: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: rs(58),
    backgroundColor: '#F8FAFC',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderTopLeftRadius: rs(20),
    borderTopRightRadius: rs(20),
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: rs(14),
    alignItems: 'center',
  },
  pbBottomCol: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  pbBottomLabel: {
    fontSize: fs(8),
    color: '#64748B',
    fontWeight: '600',
  },
  pbBottomVal: {
    fontSize: fs(9.5),
    color: '#1E293B',
    fontWeight: '800',
    marginTop: rs(1),
  }, 
  pbVerticalLine: {
    width: 0.5,
    height: rs(20),
    backgroundColor: '#CBD5E1',
    marginHorizontal: rs(4),
  },
});

export default ProfileScreen;
