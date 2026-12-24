import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import { Svg, Path } from 'react-native-svg';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from '../../../common/components/AppGradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme } from '../../../../theme/ThemeContext';
import { rs, fs } from '../../../../utils/responsive';

import { useFocusEffect } from '@react-navigation/native';
import { fetchGmcDetails, fetchClaimHistory } from '../../services/inssuranceApi';
import OrderHeading from '../../../ecommerce/constants/heading/OrderHeading';
import InsuranceTabBar from '../InsuranceTabBar';

const isValidMemberName = (name: any) => {
  if (!name) return false;
  const n = name.trim().toLowerCase();
  return n !== '' && n !== 'n/a' && n !== '—' && n !== 'null' && n !== 'undefined';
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

const HealthDashboard: React.FC = () => {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<any>();
  const { isDark } = useAppTheme();

  const [gmcDetails, setGmcDetails] = useState<any | null>(null);
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadGmc = React.useCallback(async () => {
    try {
      const [gmcRes, claimsRes] = await Promise.all([
        fetchGmcDetails(),
        fetchClaimHistory()
      ]);
      if (gmcRes.success) {
        setGmcDetails(gmcRes.data);
      }
      if (claimsRes.success && Array.isArray(claimsRes.data)) {
        setClaims(claimsRes.data);
      }
    } catch (err) {
      console.error('Error loading GMC details / claims on Dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadGmc();
  }, [loadGmc]);

  useFocusEffect(
    React.useCallback(() => {
      loadGmc();
    }, [loadGmc])
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#000000' : '#F9FAFB' }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Header Row (Back Button + Greeting on Left, Profile Icon on Right) */}
      <OrderHeading
        title={translateUi('common:healthInsurance')}
        isDark={isDark}
        fallbackRouteNames={['HealthDashboard', 'Home', 'Dashboard']}
        onHelpPress={() => (navigation as any).navigate('HelpForm', { context: 'dashboard' })}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContainer}>

        {/* Title Block */}
        <View style={styles.titleBlock}>
          <Text style={[styles.titleText, { color: isDark ? '#FFFFFF' : '#111111' }]}>
            {translateUi('common:healthInsurance')}
          </Text>
          <Text style={[styles.subTitleText, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
            Your health. Our priority.
          </Text>
        </View>

        {/* Care Health Insurance Card */}
        {loading ? (
          <View style={[styles.careCard, { justifyContent: 'center', alignItems: 'center', minHeight: rs(200) }]}>
            <ActivityIndicator size="large" color="#FFFFFF" />
          </View>
        ) : gmcDetails ? (
          gmcDetails.policy_type === 'Group Health Card' ? (
            /* GROUP HEALTH CARD LAYOUT (Matches attached image) */
            <LinearGradient
              colors={['#0284c7', '#0369a1', '#075985']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.careCard, { paddingVertical: rs(10), paddingHorizontal: rs(12) }]}
            >
              <CardPattern />
              
              {/* Header row */}
              <View style={styles.groupCardHeader}>
                <View style={styles.careLogoContainer}>
                  <View style={styles.careLogoBox}>
                    <Text style={styles.careLogoText}>care</Text>
                  </View>
                  <View style={styles.careLogoSubBox}>
                    <Text style={styles.careLogoSubText}>{translateUi('common:health')}</Text>
                    <Text style={styles.careLogoSubTextMin}>{translateUi('common:insuranceHeading')}</Text>
                  </View>
                </View>
                
                <View style={styles.groupHeaderRight}>
                  <Text style={styles.groupHeaderRightText}>Policy Number : {gmcDetails.policy_number || '—'}</Text>
                  <Text style={styles.groupHeaderRightText}>Member Id : {gmcDetails.member_id || '—'}</Text>
                  <Text style={styles.groupHeaderRightText}>Valid Upto : {gmcDetails.valid_till || '—'}</Text>
                </View>
              </View>

              {/* Policy type & company row */}
              <View style={{ marginTop: rs(6) }}>
                <Text style={styles.groupPolicyText}>Policy Type : {gmcDetails.policy_type || 'Group Health Insurance'}</Text>
                <Text style={styles.groupCompanyText}>{gmcDetails.policy_company_name || gmcDetails.company_name || '—'}</Text>

                {/* Members Table - Spanning 100% full width */}
                <View style={styles.groupTableContainer}>
                  <View style={styles.groupTableHeader}>
                    <Text style={[styles.groupColHeader, { width: '50%' }]}>{translateUi('common:name')}</Text>
                    <Text style={[styles.groupColHeader, { width: '27%' }]}>Client Id</Text>
                    <Text style={[styles.groupColHeader, { width: '23%' }]}>Dob</Text>
                  </View>
                  
                  {[
                    isValidMemberName(gmcDetails.name) && { name: gmcDetails.name, clientId: gmcDetails.client_id || '—', dob: gmcDetails.dob || '—' },
                    isValidMemberName(gmcDetails.member_1_name) && { name: gmcDetails.member_1_name, clientId: gmcDetails.member_1_client_id || '—', dob: gmcDetails.member_1_dob || '—' },
                    isValidMemberName(gmcDetails.member_2_name) && { name: gmcDetails.member_2_name, clientId: gmcDetails.member_2_client_id || '—', dob: gmcDetails.member_2_dob || '—' },
                    isValidMemberName(gmcDetails.member_3_name) && { name: gmcDetails.member_3_name, clientId: gmcDetails.member_3_client_id || '—', dob: gmcDetails.member_3_dob || '—' },
                    isValidMemberName(gmcDetails.member_4_name) && { name: gmcDetails.member_4_name, clientId: gmcDetails.member_4_client_id || '—', dob: gmcDetails.member_4_dob || '—' },
                    isValidMemberName(gmcDetails.member_5_name) && { name: gmcDetails.member_5_name, clientId: gmcDetails.member_5_client_id || '—', dob: gmcDetails.member_5_dob || '—' }
                  ].filter(Boolean).map((m: any, idx) => (
                    <View key={idx} style={styles.groupTableRow}>
                      <Text style={[styles.groupColVal, { width: '50%' }]} numberOfLines={1}>{m.name.toUpperCase()}</Text>
                      <Text style={[styles.groupColVal, { width: '27%' }]} numberOfLines={1}>{m.clientId}</Text>
                      <Text style={[styles.groupColVal, { width: '23%' }]} numberOfLines={1}>{m.dob}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* View E-Card Button (Centered at bottom) */}
              <View style={{ alignItems: 'center', marginTop: rs(10) }}>
                <TouchableOpacity 
                  style={[styles.eCardBtn, { backgroundColor: '#FFFFFF', alignSelf: 'center', paddingHorizontal: rs(16) }]} 
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('MyECardScreen')}
                >
                  <MaterialCommunityIcons name="card-bulleted-outline" size={12} color="#1F1F1F" style={{ marginRight: 4 }} />
                  <Text style={[styles.eCardBtnText, { color: '#1F1F1F' }]}>{translateUi('common:viewECard')}</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          ) : (
            /* PERSONAL HEALTH CARD LAYOUT */
            <LinearGradient
              colors={isDark ? ['#007ca5', '#005b7f', '#002534'] : ['#4ec3e4', '#007ca5', '#005b7f']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.careCard}
            >
              <CardPattern />
              
              <View style={styles.cardHeader}>
                <View style={styles.careLogoContainer}>
                  <View style={styles.careLogoBox}>
                    <Text style={styles.careLogoText}>care</Text>
                  </View>
                  <View style={styles.careLogoSubBox}>
                    <Text style={styles.careLogoSubText}>{translateUi('common:health')}</Text>
                    <Text style={styles.careLogoSubTextMin}>{translateUi('common:insuranceHeading')}</Text>
                  </View>
                </View>

                <View style={styles.activeBadge}>
                  <MaterialCommunityIcons name="check" size={10} color="#FFFFFF" style={{ marginRight: 2 }} />
                  <Text style={styles.activeText}>{translateUi('common:active')}</Text>
                </View>
              </View>

              <View style={styles.carePolicyRowDashboard}>
                <Text style={styles.cardLabel}>{translateUi('common:policyType')}</Text>
                <Text style={styles.cardValue}>{gmcDetails.policy_type || 'Personal Health Card'}</Text>
              </View>

              <View style={[styles.cardInfoGrid, { marginTop: rs(10) }]}>
                <View style={styles.cardInfoCol}>
                  <Text style={styles.cardLabel}>{translateUi('common:policyNumber')}</Text>
                  <Text style={styles.cardValue}>{gmcDetails.policy_number || '—'}</Text>
                </View>
                <View style={[styles.cardInfoCol, { alignItems: 'flex-end' }]}>
                  <Text style={styles.cardLabel}>{translateUi('common:memberId')}</Text>
                  <Text style={styles.cardValue}>{gmcDetails.member_id || '—'}</Text>
                </View>
              </View>

              <View style={[styles.cardInfoGrid, { marginTop: rs(12) }]}>
                <View style={styles.cardInfoCol}>
                  <Text style={styles.cardLabel}>{translateUi('common:employeeId')}</Text>
                  <Text style={styles.cardValue}>{gmcDetails.employee_id || '—'}</Text>
                </View>
                <View style={styles.cardInfoCol}>
                  <Text style={styles.cardLabel}>{translateUi('common:validTill')}</Text>
                  <View style={styles.dateRow}>
                    <MaterialCommunityIcons name="calendar" size={11} color="rgba(255,255,255,0.7)" style={{ marginRight: 3 }} />
                    <Text style={styles.cardValue}>{gmcDetails.valid_till || '—'}</Text>
                  </View>
                </View>
                <View style={[styles.cardInfoCol, { alignItems: 'flex-end' }]}>
                  <Text style={styles.cardLabel}>Family Covered</Text>
                  <View style={styles.dateRow}>
                    <MaterialCommunityIcons name="account-group" size={12} color="rgba(255,255,255,0.7)" style={{ marginRight: 3 }} />
                    <Text style={styles.cardValue}>
                      {[
                        gmcDetails.member_1_name,
                        gmcDetails.member_2_name,
                        gmcDetails.member_3_name,
                        gmcDetails.member_4_name,
                        gmcDetails.member_5_name
                      ].filter(Boolean).length + 1}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <TouchableOpacity 
                  style={styles.eCardBtn} 
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('MyECardScreen')}
                >
                  <MaterialCommunityIcons name="card-bulleted-outline" size={13} color={isDark ? '#111111' : '#1F1F1F'} style={{ marginRight: 4 }} />
                  <Text style={[styles.eCardBtnText, { color: isDark ? '#111111' : '#1F1F1F' }]}>{translateUi('common:viewECard')}</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          )
        ) : (
          /* NO GMC CARD FALLBACK */
          <View style={[styles.careCard, { justifyContent: 'center', alignItems: 'center', minHeight: rs(140), backgroundColor: isDark ? '#151517' : '#F3F4F6' }]}>
            <MaterialCommunityIcons name="shield-alert-outline" size={32} color={isDark ? '#52525B' : '#9CA3AF'} />
            <Text style={{ color: isDark ? '#A1A1AA' : '#6B7280', fontSize: fs(13), fontFamily: 'Manrope', fontWeight: '700', marginTop: rs(6) }}>{translateUi('common:noHealthCard')}</Text>
          </View>
        )}

        {/* Health Tip of the Day - Full Width */}
        <LinearGradient
          colors={['#005b7f', '#003950']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fullWidthTipCard}
        >
          <View style={styles.tipContentRow}>
            <View style={{ flex: 1, paddingRight: rs(12) }}>
              <View style={styles.tipCheckedRow}>
                <MaterialCommunityIcons name="check-circle" size={12} color="#10B981" style={{ marginRight: 4 }} />
                <Text style={styles.tipCheckText}>HEALTH TIP OF THE DAY</Text>
              </View>
              <Text style={styles.fullWidthTipTitle}>Drink enough water</Text>
              <Text style={styles.fullWidthTipSub}>Stay hydrated, boost energy and keep your body in balance.</Text>
            </View>
            <MaterialCommunityIcons name="water-outline" size={44} color="rgba(255,255,255,0.75)" style={{ alignSelf: 'center' }} />
          </View>
        </LinearGradient>

        {/* Quick Actions Header */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>
            Quick Actions
          </Text>
        </View>

        {/* Quick Actions (50/50 split in one row) */}
        <View style={styles.actionsGrid}>
          {/* Button 1: Cashless Claim */}
          <TouchableOpacity 
            style={[styles.actionCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]} 
            activeOpacity={0.8}
            onPress={() => navigation.navigate('ClaimEnquiryFormScreen', { claimType: 'cashless' })}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#F3F4F6' }]}>
              <MaterialCommunityIcons name="file-document-outline" size={24} color="#111111" />
            </View>
            <Text style={[styles.actionTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>{translateUi('common:cashlessClaim')}</Text>
            <Text style={[styles.actionSub, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>Get treatment at network hospital</Text>
          </TouchableOpacity>

          {/* Button 2: Reimbursement Claim */}
          <TouchableOpacity 
            style={[styles.actionCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]} 
            activeOpacity={0.8}
            onPress={() => navigation.navigate('ClaimEnquiryFormScreen', { claimType: 'reimbursement' })}
          >
            <View style={[styles.actionIconBox, { backgroundColor: '#F3F4F6' }]}>
              <MaterialCommunityIcons name="credit-card-outline" size={24} color="#111111" />
            </View>
            <Text style={[styles.actionTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>{translateUi('common:reimbursementClaim')}</Text>
            <Text style={[styles.actionSub, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>Submit bills and refund expenses</Text>
          </TouchableOpacity>
        </View>

        {/* Benefits at a glance Header */}
        <View style={[styles.sectionHeader, { marginTop: rs(24) }]}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>
            Benefits at a glance
          </Text>
        </View>

        {/* Benefits grid (2 x 2, equal cards) */}
        <View style={styles.benefitsContainer}>
          {[
            { icon: 'shield-outline', label: translateUi('insurance:sumInsured'), value: '₹10,00,000' },
            { icon: 'hospital-building', label: 'Cashless hospitals', value: '6200+' },
            { icon: 'account-group-outline', label: 'Members covered', value: '4' },
            { icon: 'heart-flash', label: 'Wellness benefits', value: 'Included' },
          ].map(item => (
            <View key={item.label} style={[styles.benefitCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]}>
              <View style={[styles.benefitIconTile, { backgroundColor: isDark ? '#2A2A2E' : '#F3F4F6' }]}>
                <MaterialCommunityIcons name={item.icon} size={20} color={isDark ? '#FFFFFF' : '#111111'} />
              </View>
              <Text style={[styles.benefitVal, { color: isDark ? '#FFFFFF' : '#111111' }]} numberOfLines={1} adjustsFontSizeToFit>{item.value}</Text>
              <Text style={[styles.benefitLabel, { color: isDark ? '#A1A1AA' : '#6B7280' }]} numberOfLines={1}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* How claims work */}
        <View style={[styles.sectionHeader, { marginTop: rs(24) }]}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>
            How claims work
          </Text>
        </View>

        <View style={[styles.howCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]}>
          {[
            { icon: 'file-document-edit-outline', title: 'Raise a claim', sub: 'Intimate your claim in a few steps' },
            { icon: 'shield-search', title: translateUi('common:review'), sub: 'We review your documents' },
            { icon: 'hand-coin-outline', title: 'Settlement', sub: 'The amount is settled to you' },
          ].map((step, index, all) => (
            <View key={step.title} style={styles.howRow}>
              <View style={styles.howRail}>
                <View style={[styles.howNumber, { backgroundColor: isDark ? '#FFFFFF' : '#111111' }]}>
                  <Text style={[styles.howNumberText, { color: isDark ? '#000000' : '#FFFFFF' }]}>{index + 1}</Text>
                </View>
                {index < all.length - 1 ? <View style={[styles.howLine, { backgroundColor: isDark ? '#2A2A2E' : '#E5E7EB' }]} /> : null}
              </View>
              <View style={[styles.howBody, index === all.length - 1 && { paddingBottom: 0 }]}>
                <View style={styles.howTitleRow}>
                  <MaterialCommunityIcons name={step.icon} size={18} color={isDark ? '#FFFFFF' : '#111111'} />
                  <Text style={[styles.howTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>{step.title}</Text>
                </View>
                <Text style={[styles.howSub, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>{step.sub}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Video guides */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('GmcProcessVideosScreen')}
          style={[styles.videoCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]}
        >
          <View style={[styles.videoPlay, { backgroundColor: isDark ? '#FFFFFF' : '#111111' }]}>
            <MaterialCommunityIcons name="play" size={20} color={isDark ? '#000000' : '#FFFFFF'} style={{ marginLeft: 2 }} />
          </View>
          <View style={styles.videoCopy}>
            <Text style={[styles.videoTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>Video guides</Text>
            <Text style={[styles.videoSub, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
              4 short videos on cashless, PED cover and claims
            </Text>
          </View>
          <View style={[styles.videoWatch, { backgroundColor: isDark ? '#FFFFFF' : '#111111' }]}>
            <Text style={[styles.videoWatchText, { color: isDark ? '#000000' : '#FFFFFF' }]}>Watch</Text>
          </View>
        </TouchableOpacity>

        {/* Bottom Recent Claims Row */}
        <View style={{ marginTop: rs(24), marginBottom: rs(12) }}>
          <View style={styles.sectionHeaderCompact}>
            <Text style={[styles.sectionTitleCompact, { color: isDark ? '#FFFFFF' : '#111111' }]}>
              Recent Claims
            </Text>
            {claims.length > 0 && (
              <TouchableOpacity 
                activeOpacity={0.6}
                onPress={() => navigation.navigate('HealthClaimsScreen')}
              >
                <Text style={styles.viewAllTextCompact}>{translateUi('common:viewAll')}</Text>
              </TouchableOpacity>
            )}
          </View>

          {claims.length === 0 ? (
            <View style={[styles.recentClaimCardFull, { backgroundColor: isDark ? '#151517' : '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingVertical: rs(24) }]}>
              <Text style={{ color: isDark ? '#A1A1AA' : '#6B7280', fontSize: fs(13.5), fontFamily: 'Manrope', fontWeight: '600' }}>
                No recent claims found
              </Text>
            </View>
          ) : (
            <View style={{ gap: rs(10) }}>
              {claims.slice(0, 3).map((claim, index) => {
                const isApproved = claim.status?.toLowerCase() === 'approved';
                const isRejected = claim.status?.toLowerCase() === 'rejected';
                
                // Badging styles
                let badgeBg = '#FEF3C7';
                let badgeText = '#D97706';
                let badgeIcon = 'clock-outline';
                if (isApproved) {
                  badgeBg = '#ECFDF5';
                  badgeText = '#16A34A';
                  badgeIcon = 'check';
                } else if (isRejected) {
                  badgeBg = '#FEE2E2';
                  badgeText = '#DC2626';
                  badgeIcon = 'close';
                }

                return (
                  <View 
                    key={claim.id || index} 
                    style={[styles.recentClaimCardFull, { backgroundColor: isDark ? '#151517' : '#FFFFFF', marginBottom: 0 }]}
                  >
                    <View style={styles.claimHeaderRow}>
                      <View style={[styles.claimTag, { backgroundColor: claim.claim_type?.toLowerCase()?.includes('reimbursement') ? '#F3F4F6' : '#F3F4F6' }]}>
                        <Text style={[styles.claimTagText, { color: claim.claim_type?.toLowerCase()?.includes('reimbursement') ? '#111111' : '#111111' }]}>
                          {(claim.claim_type || 'CLAIM').toUpperCase()}
                        </Text>
                      </View>
                      <Text style={[styles.claimDate, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
                        {claim.admission_date || '—'}
                      </Text>
                    </View>

                    <Text style={[styles.claimHospital, { color: isDark ? '#FFFFFF' : '#111111' }]}>
                      {claim.hospital_name || '—'}
                    </Text>
                    <Text style={[styles.claimSubject, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
                      Diagnosis: {claim.diagnosis || '—'}
                    </Text>

                    <View style={styles.claimFooterRow}>
                      <Text style={[styles.claimId, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
                        CLM{claim.id}
                      </Text>
                      <View style={[styles.approvedBadge, { backgroundColor: badgeBg }]}>
                        <MaterialCommunityIcons name={badgeIcon as any} size={10} color={badgeText} style={{ marginRight: 2 }} />
                        <Text style={[styles.approvedText, { color: badgeText }]}>{claim.status || 'Under Review'}</Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Custom Bottom Tab Bar (Fixed height matching typical TabBar layout) */}
      <InsuranceTabBar active="home" />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rs(16),
    paddingVertical: rs(10),
    marginTop: rs(24),
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(10),
  },
  backBtn: {
    width: rs(34),
    height: rs(34),
    borderRadius: rs(17),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.06)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  scrollContainer: {
    paddingHorizontal: rs(16),
    paddingBottom: rs(96), // Space for bottom tab bar
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: rs(16),
  },
  userLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
  },
  userText: {
    marginLeft: rs(10),
  },
  helloText: {
    fontSize: fs(15.5),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  greetingText: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '500',
    marginTop: rs(1),
  },
  titleBlock: {
    marginTop: rs(8),
  },
  titleText: {
    fontSize: fs(24),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  subTitleText: {
    fontSize: fs(13),
    fontFamily: 'Manrope', fontWeight: '600',
    marginTop: rs(2),
  },
  careCard: {
    borderRadius: rs(20),
    padding: rs(14),
    marginTop: rs(16),
    marginHorizontal: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: rs(8),
  },
  careLogoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  careLogoBox: {
    backgroundColor: '#FBBF24',
    paddingHorizontal: rs(6),
    paddingVertical: rs(2),
    borderRadius: rs(4),
    marginRight: rs(4),
  },
  careLogoText: {
    fontSize: fs(15.5),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#111111',
  },
  careLogoSubBox: {
    justifyContent: 'center',
  },
  careLogoSubText: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#FBBF24',
    lineHeight: fs(9.5),
  },
  careLogoSubTextMin: {
    fontSize: fs(10),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: fs(8),
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16A34A',
    paddingHorizontal: rs(8),
    paddingVertical: rs(3),
    borderRadius: rs(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  activeText: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#FFFFFF',
  },
  carePolicyRowDashboard: {
    marginTop: rs(6),
  },
  cardInfoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardInfoCol: {
    flex: 1,
  },
  cardLabel: {
    fontSize: fs(12),
    color: 'rgba(255,255,255,0.7)',
    fontFamily: 'Manrope', fontWeight: '600',
    textTransform: 'uppercase',
  },
  cardValue: {
    fontSize: fs(13),
    color: '#FFFFFF',
    fontFamily: 'Manrope', fontWeight: '700',
    marginTop: rs(1),
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardFooter: {
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255,255,255,0.15)',
    paddingTop: rs(10),
    marginTop: rs(12),
    alignItems: 'flex-end',
  },
  eCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: rs(10),
    paddingVertical: rs(5),
    borderRadius: rs(6),
  },
  eCardBtnText: {
    fontSize: fs(13),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: rs(20),
    marginBottom: rs(8),
  },
  sectionTitle: {
    fontSize: fs(15.5),
    fontFamily: 'Manrope', fontWeight: '700',
    letterSpacing: 0.2,
  },
  viewAllText: {
    fontSize: fs(12),
    color: '#111111',
    fontFamily: 'Manrope', fontWeight: '700',
  },
  actionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  actionCard: {
    flex: 1,
    borderRadius: rs(20),
    padding: rs(12),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.05)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
    minHeight: rs(125),
  },
  actionIconBox: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(10),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rs(8),
  },
  actionTitle: {
    fontSize: fs(13.5),
    fontFamily: 'Manrope', fontWeight: '700',
    marginBottom: rs(2),
  },
  actionSub: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '500',
    lineHeight: fs(12),
  },
  benefitsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: rs(12),
  },
  benefitCard: {
    width: '48.5%',
    borderRadius: rs(20),
    padding: rs(14),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.05)',
    alignItems: 'flex-start',
    justifyContent: 'center',
    minHeight: rs(112),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  benefitIconTile: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rs(10),
  },
  benefitLabel: {
    fontSize: fs(12.5),
    fontFamily: 'Manrope', fontWeight: '600',
    marginTop: rs(2),
    alignSelf: 'stretch',
  },
  benefitVal: {
    fontSize: fs(19),
    fontFamily: 'Manrope', fontWeight: '800',
    alignSelf: 'stretch',
  },
  processContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: rs(20),
    padding: rs(12),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.05)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  processItem: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
    paddingVertical: rs(6),
  },
  processStepCircle: {
    position: 'absolute',
    top: 0,
    left: rs(12),
    width: rs(12),
    height: rs(12),
    borderRadius: rs(6),
    backgroundColor: '#1F1F1F',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  processStepText: {
    fontSize: fs(10),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#FFFFFF',
  },
  processTitle: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '700',
    marginTop: rs(6),
    marginBottom: rs(1),
  },
  processSub: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '500',
    textAlign: 'center',
    lineHeight: fs(10),
    paddingHorizontal: rs(4),
  },
  processDivider: {
    width: rs(16),
    height: 1,
    borderWidth: 0.5,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    marginBottom: rs(12),
  },
  watchVideosHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rs(2),
  },
  videoQuickBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: rs(12),
    borderRadius: rs(20),
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: rs(10),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  videoBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  videoRedPlayIcon: {
    width: rs(30),
    height: rs(30),
    borderRadius: rs(15),
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoBannerTitle: {
    fontSize: fs(13.5),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  videoBannerSub: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '500',
    marginTop: rs(1),
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: rs(24),
  },
  bottomCol: {
    flex: 1,
  },
  sectionHeaderCompact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: rs(8),
  },
  sectionTitleCompact: {
    fontSize: fs(13),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  viewAllTextCompact: {
    fontSize: fs(12),
    color: '#111111',
    fontFamily: 'Manrope', fontWeight: '700',
  },
  recentClaimCard: {
    borderRadius: rs(20),
    padding: rs(10),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.05)',
    minHeight: rs(115),
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  claimHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  claimTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: rs(6),
    paddingVertical: rs(2),
    borderRadius: rs(4),
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.2)',
  },
  claimTagText: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#111111',
  },
  claimHospital: {
    fontSize: fs(13),
    fontFamily: 'Manrope', fontWeight: '700',
    marginTop: rs(6),
  },
  claimSubject: {
    fontSize: fs(11.5),
    fontFamily: 'Manrope', fontWeight: '500',
    marginTop: rs(2),
  },
  claimDate: {
    fontSize: fs(11),
    fontFamily: 'Manrope', fontWeight: '500',
  },
  claimFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: rs(8),
  },
  claimId: {
    fontSize: fs(11),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  approvedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: rs(6),
    paddingVertical: rs(2),
    borderRadius: rs(10),
  },
  approvedText: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#16A34A',
  },
  fullWidthTipCard: {
    borderRadius: rs(20),
    padding: rs(14),
    marginTop: rs(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  tipContentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  fullWidthTipTitle: {
    fontSize: fs(15.5),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#FFFFFF',
    marginTop: rs(6),
  },
  fullWidthTipSub: {
    fontSize: fs(12),
    color: 'rgba(255,255,255,0.85)',
    fontFamily: 'Manrope', fontWeight: '500',
    lineHeight: fs(13),
    marginTop: rs(3),
  },
  tipCheckedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: rs(8),
    paddingVertical: rs(3),
    borderRadius: rs(10),
    alignSelf: 'flex-start',
  },
  tipCheckText: {
    fontSize: fs(12),
    color: '#FFFFFF',
    fontFamily: 'Manrope', fontWeight: '700',
  },
  recentClaimCardFull: {
    borderRadius: rs(20),
    padding: rs(14),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.05)',
    marginTop: rs(10),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: rs(68),
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 0.5,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 4,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    height: '100%',
  },
  tabLabel: {
    fontSize: fs(13),
    marginTop: rs(2),
    fontFamily: 'Manrope', fontWeight: '600',
  },
  // Group Card Styles
  groupCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: rs(6),
  },
  groupHeaderRight: {
    alignItems: 'flex-end',
  },
  groupHeaderRightText: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  groupPolicyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: rs(4),
  },
  groupPolicyText: {
    fontSize: fs(11.5),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#FFFFFF',
  },
  groupCompanyText: {
    fontSize: fs(11),
    fontFamily: 'Manrope', fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.75)',
    marginTop: rs(1),
  },
  groupTableContainer: {
    marginTop: rs(6),
    width: '100%',
  },
  groupTableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.3)',
    paddingBottom: rs(1.5),
  },
  groupColHeader: {
    fontSize: fs(12),
    color: 'rgba(255, 255, 255, 0.6)',
    fontFamily: 'Manrope', fontWeight: '700',
    textTransform: 'uppercase',
  },
  groupTableRow: {
    flexDirection: 'row',
    paddingVertical: rs(1.5),
  },
  groupColVal: {
    fontSize: fs(11),
    color: '#FFFFFF',
    fontFamily: 'Manrope', fontWeight: '700',
  },
  groupValidCol: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    paddingTop: rs(12),
  },
  groupValidLabel: {
    fontSize: fs(12),
    color: 'rgba(255, 255, 255, 0.6)',
    fontFamily: 'Manrope', fontWeight: '700',
    textTransform: 'uppercase',
  },
  groupValidValue: {
    fontSize: fs(11.5),
    color: '#FFFFFF',
    fontFamily: 'Manrope', fontWeight: '700',
    marginTop: rs(2),
  },
  howCard: {
    marginHorizontal: rs(16), marginTop: rs(12), borderRadius: rs(20), padding: rs(18),
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
  },
  howRow: { flexDirection: 'row' },
  howRail: { alignItems: 'center', width: rs(30), marginRight: rs(12) },
  howNumber: { width: rs(28), height: rs(28), borderRadius: rs(14), alignItems: 'center', justifyContent: 'center' },
  howNumberText: { fontSize: fs(13), fontFamily: 'Manrope', fontWeight: '800' },
  howLine: { width: 2, flex: 1, marginVertical: rs(4), borderRadius: 1 },
  howBody: { flex: 1, paddingBottom: rs(18) },
  howTitleRow: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
  howTitle: { fontSize: fs(15), fontFamily: 'Manrope', fontWeight: '700' },
  howSub: { fontSize: fs(13), lineHeight: fs(19), marginTop: rs(3) },
  videoCard: {
    marginHorizontal: rs(16), marginTop: rs(12), borderRadius: rs(20), padding: rs(14),
    flexDirection: 'row', alignItems: 'center', gap: rs(12),
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 2,
  },
  videoPlay: { width: rs(44), height: rs(44), borderRadius: rs(22), alignItems: 'center', justifyContent: 'center' },
  videoCopy: { flex: 1 },
  videoTitle: { fontSize: fs(15), fontFamily: 'Manrope', fontWeight: '700' },
  videoSub: { fontSize: fs(12.5), lineHeight: fs(18), marginTop: rs(2) },
  videoWatch: { borderRadius: rs(20), paddingHorizontal: rs(16), paddingVertical: rs(9) },
  videoWatchText: { fontSize: fs(13), fontFamily: 'Manrope', fontWeight: '700' },
});

export default HealthDashboard;
