import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme } from '../../../../theme/ThemeContext';
import { rs, fs } from '../../../../utils/responsive';
import OrderHeading from '../../../ecommerce/constants/heading/OrderHeading';

const StartClaimScreen: React.FC = () => {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<any>();
  const { isDark } = useAppTheme();

  const [selectedMember, setSelectedMember] = useState('self');

  const members = [
    { id: 'self', relation: 'Self', name: 'Ravi Kumar', info: 'Primary Insured', icon: 'account', color: '#1F1F1F' },
    { id: 'spouse', relation: 'Spouse', name: 'Pooja Kumar', info: 'DOB: 12-Jun-1986', icon: 'account-outline', color: '#111111' },
    { id: 'child1', relation: 'Child 1', name: 'Aarav Kumar', info: 'DOB: 04-Apr-2015', icon: 'account-outline', color: '#10B981' },
    { id: 'child2', relation: 'Child 2', name: 'Anaya Kumar', info: 'DOB: 21-Sep-2018', icon: 'account-outline', color: '#10B981' },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#000000' : '#F9FAFB' }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header bar */}
      <OrderHeading
        title="Start a Claim"
        isDark={isDark}
        fallbackRouteNames={['HealthDashboard', 'Home', 'Dashboard']}
        onHelpPress={() => (navigation as any).navigate('HelpForm', { context: 'dashboard' })}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContainer}>
        
        {/* Select Member section */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>{translateUi('insurance:selectMember')}</Text>
          <Text style={[styles.sectionSub, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
            Choose the member for whom you want to raise a claim
          </Text>

          <View style={styles.membersGrid}>
            {members.map((member) => {
              const isSelected = selectedMember === member.id;
              return (
                <TouchableOpacity
                  key={member.id}
                  style={[
                    styles.memberCard,
                    { 
                      backgroundColor: isDark ? '#151517' : '#FFFFFF',
                      borderColor: isSelected ? '#111111' : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)',
                    }
                  ]}
                  onPress={() => setSelectedMember(member.id)}
                  activeOpacity={0.8}
                >
                  {isSelected && (
                    <View style={styles.checkBadge}>
                      <MaterialCommunityIcons name="check" size={8} color="#FFFFFF" />
                    </View>
                  )}
                  <View style={[styles.memberIconBox, { backgroundColor: isSelected ? '#F3F4F6' : isDark ? '#27272A' : '#F3F4F6' }]}>
                    <MaterialCommunityIcons name={member.icon} size={26} color={isSelected ? '#111111' : member.color} />
                  </View>
                  <Text style={[styles.memberRelation, { color: isSelected ? '#111111' : isDark ? '#E4E4E7' : '#1F1F1F' }]}>
                    {member.relation}
                  </Text>
                  <Text style={[styles.memberName, { color: isDark ? '#D4D4D8' : '#4B5563' }]} numberOfLines={1}>
                    {member.name}
                  </Text>
                  <Text style={[styles.memberInfo, { color: isDark ? '#71717A' : '#9CA3AF' }]} numberOfLines={1}>
                    {member.info}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Choose Claim Type section */}
        <View style={[styles.sectionBlock, { marginTop: rs(20) }]}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>Choose Claim Type</Text>
          <Text style={[styles.sectionSub, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
            Select how you want to settle your medical expenses
          </Text>

          <View style={styles.claimTypesRow}>
            {/* Cashless Claim Card */}
            <View style={[styles.typeCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]}>
              <View style={[styles.typeIconBox, { backgroundColor: '#ECFDF5' }]}>
                <MaterialCommunityIcons name="plus" size={20} color="#10B981" />
              </View>
              <Text style={[styles.typeTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>{translateUi('common:cashlessClaim')}</Text>
              <Text style={[styles.typeDesc, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
                Get treated at a network hospital without paying eligible amount from your pocket.
              </Text>
              
              <View style={styles.bulletsList}>
                <View style={styles.bulletRow}>
                  <MaterialCommunityIcons name="check-circle" size={15} color="#10B981" style={{ marginRight: 4 }} />
                  <Text style={[styles.bulletText, { color: isDark ? '#D4D4D8' : '#374151' }]}>Treatment at network hospitals</Text>
                </View>
                <View style={styles.bulletRow}>
                  <MaterialCommunityIcons name="check-circle" size={15} color="#10B981" style={{ marginRight: 4 }} />
                  <Text style={[styles.bulletText, { color: isDark ? '#D4D4D8' : '#374151' }]}>No upfront payment for eligible bills</Text>
                </View>
                <View style={styles.bulletRow}>
                  <MaterialCommunityIcons name="check-circle" size={15} color="#10B981" style={{ marginRight: 4 }} />
                  <Text style={[styles.bulletText, { color: isDark ? '#D4D4D8' : '#374151' }]}>Ideal for planned or emergency hosp.</Text>
                </View>
              </View>

              <TouchableOpacity 
                style={styles.actionBtnSolid} 
                activeOpacity={0.8}
                onPress={() => navigation.navigate('FindHospitalScreen')}
              >
                <Text style={styles.actionBtnTextSolid}>Start Cashless Claim</Text>
              </TouchableOpacity>
            </View>

            {/* Reimbursement Claim Card */}
            <View style={[styles.typeCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]}>
              <View style={[styles.typeIconBox, { backgroundColor: '#F3F4F6' }]}>
                <MaterialCommunityIcons name="currency-inr" size={20} color="#111111" />
              </View>
              <Text style={[styles.typeTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>{translateUi('common:reimbursementClaim')}</Text>
              <Text style={[styles.typeDesc, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
                Pay first from your pocket and upload bills & documents to get reimbursed as per policy.
              </Text>

              <View style={styles.bulletsList}>
                <View style={styles.bulletRow}>
                  <MaterialCommunityIcons name="check-circle" size={15} color="#111111" style={{ marginRight: 4 }} />
                  <Text style={[styles.bulletText, { color: isDark ? '#D4D4D8' : '#374151' }]}>Any hospital is eligible</Text>
                </View>
                <View style={styles.bulletRow}>
                  <MaterialCommunityIcons name="check-circle" size={15} color="#111111" style={{ marginRight: 4 }} />
                  <Text style={[styles.bulletText, { color: isDark ? '#D4D4D8' : '#374151' }]}>Upload bills & documents</Text>
                </View>
                <View style={styles.bulletRow}>
                  <MaterialCommunityIcons name="check-circle" size={15} color="#111111" style={{ marginRight: 4 }} />
                  <Text style={[styles.bulletText, { color: isDark ? '#D4D4D8' : '#374151' }]}>Amount credited to your bank account</Text>
                </View>
              </View>

              <TouchableOpacity 
                style={[styles.actionBtnBorder, { borderColor: '#111111' }]} 
                activeOpacity={0.8}
                onPress={() => navigation.navigate('ReimbursementDetailsScreen')}
              >
                <Text style={[styles.actionBtnTextBorder, { color: '#111111' }]}>Start Reimbursement Claim</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Claim Types Comparison Row info */}
        <View style={[styles.comparisonBox, { backgroundColor: isDark ? '#151517' : '#F3F4F6' }]}>
          <MaterialCommunityIcons name="information" size={20} color="#1F1F1F" />
          <View style={styles.comparisonCol}>
            <Text style={[styles.comparisonLabel, { color: '#1F1F1F' }]}>{translateUi('common:cashlessClaim')}</Text>
            <Text style={[styles.comparisonText, { color: isDark ? '#A1A1AA' : '#4B5563' }]}>
              Treatment at network hospital without paying eligible amount from your pocket.
            </Text>
          </View>
          <View style={styles.comparisonCol}>
            <Text style={[styles.comparisonLabel, { color: '#111111' }]}>{translateUi('common:reimbursementClaim')}</Text>
            <Text style={[styles.comparisonText, { color: isDark ? '#A1A1AA' : '#4B5563' }]}>
              You pay first and later upload bills & documents for reimbursement.
            </Text>
          </View>
          <MaterialCommunityIcons name="clipboard-check-outline" size={28} color={isDark ? '#A1A1AA' : '#6B7280'} />
        </View>

        {/* What you'll need section */}
        <View style={[styles.sectionBlock, { marginTop: rs(20) }]}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111111' }]}>What you'll need</Text>
          <View style={styles.requirementsGrid}>
            <View style={[styles.reqCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]}>
              <MaterialCommunityIcons name="card-bulleted-outline" size={26} color="#111111" />
              <Text style={[styles.reqTitle, { color: isDark ? '#E4E4E7' : '#1F1F1F' }]}>E-Card</Text>
              <Text style={[styles.reqSub, { color: isDark ? '#71717A' : '#9CA3AF' }]}>Policy details</Text>
            </View>
            <View style={[styles.reqCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]}>
              <MaterialCommunityIcons name="badge-account-outline" size={26} color="#10B981" />
              <Text style={[styles.reqTitle, { color: isDark ? '#E4E4E7' : '#1F1F1F' }]}>{translateUi('common:idProof')}</Text>
              <Text style={[styles.reqSub, { color: isDark ? '#71717A' : '#9CA3AF' }]}>PAN / Aadhaar</Text>
            </View>
            <View style={[styles.reqCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]}>
              <MaterialCommunityIcons name="file-document-outline" size={26} color="#F59E0B" />
              <Text style={[styles.reqTitle, { color: isDark ? '#E4E4E7' : '#1F1F1F' }]}>Medical Documents</Text>
              <Text style={[styles.reqSub, { color: isDark ? '#71717A' : '#9CA3AF' }]}>Reports, Bills</Text>
            </View>
            <View style={[styles.reqCard, { backgroundColor: isDark ? '#151517' : '#FFFFFF' }]}>
              <MaterialCommunityIcons name="bank-outline" size={26} color="#111111" />
              <Text style={[styles.reqTitle, { color: isDark ? '#E4E4E7' : '#1F1F1F' }]}>Bank Details</Text>
              <Text style={[styles.reqSub, { color: isDark ? '#71717A' : '#9CA3AF' }]}>For settlement</Text>
            </View>
          </View>
        </View>

      </ScrollView>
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
  headerTitle: {
    fontSize: fs(18),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  helpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#D1D5DB',
    paddingHorizontal: rs(10),
    paddingVertical: rs(5),
    borderRadius: rs(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  helpText: {
    fontSize: fs(13),
    fontFamily: 'Manrope', fontWeight: '700',
    color: '#111111',
  },
  scrollContainer: {
    paddingHorizontal: rs(16),
    paddingBottom: rs(32),
  },
  sectionBlock: {
    marginTop: rs(10),
  },
  sectionTitle: {
    fontSize: fs(15.5),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  sectionSub: {
    fontSize: fs(13),
    fontFamily: 'Manrope', fontWeight: '600',
    marginTop: rs(2),
  },
  membersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
    marginTop: rs(14),
  },
  memberCard: {
    width: '48.5%',
    borderRadius: rs(14),
    padding: rs(14),
    borderWidth: 1.5,
    alignItems: 'center',
    position: 'relative',
  },
  checkBadge: {
    position: 'absolute',
    top: rs(6),
    right: rs(6),
    width: rs(12),
    height: rs(12),
    borderRadius: rs(6),
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberIconBox: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(21),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rs(6),
  },
  memberRelation: {
    fontSize: fs(13.5),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  memberName: {
    fontSize: fs(13),
    fontFamily: 'Manrope', fontWeight: '600',
    marginTop: rs(2),
  },
  memberInfo: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '500',
    marginTop: rs(1),
  },
  claimTypesRow: {
    flexDirection: 'row',
    gap: rs(10),
    marginTop: rs(14),
  },
  typeCard: {
    flex: 1,
    borderRadius: rs(20),
    padding: rs(14),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.06)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
    justifyContent: 'space-between',
  },
  typeIconBox: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(8),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rs(8),
  },
  typeTitle: {
    fontSize: fs(14.5),
    fontFamily: 'Manrope', fontWeight: '700',
    marginBottom: rs(4),
  },
  typeDesc: {
    fontSize: fs(12),
    lineHeight: fs(13),
    fontFamily: 'Manrope', fontWeight: '500',
    marginBottom: rs(8),
  },
  bulletsList: {
    gap: rs(4),
    marginBottom: rs(12),
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bulletText: {
    fontSize: fs(11.5),
    fontFamily: 'Manrope', fontWeight: '600',
    flex: 1,
  },
  actionBtnSolid: {
    backgroundColor: '#111111',
    paddingVertical: rs(10),
    borderRadius: rs(8),
    alignItems: 'center',
  },
  actionBtnTextSolid: {
    color: '#FFFFFF',
    fontSize: fs(13.5),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  actionBtnBorder: {
    borderWidth: 1,
    paddingVertical: rs(10),
    borderRadius: rs(8),
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  actionBtnTextBorder: {
    fontSize: fs(13.5),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  comparisonBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: rs(12),
    borderRadius: rs(20),
    marginTop: rs(18),
    gap: rs(8),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  comparisonCol: {
    flex: 1,
  },
  comparisonLabel: {
    fontSize: fs(13),
    fontFamily: 'Manrope', fontWeight: '700',
  },
  comparisonText: {
    fontSize: fs(11.5),
    lineHeight: fs(11.5),
    fontFamily: 'Manrope', fontWeight: '600',
    marginTop: rs(2),
  },
  requirementsGrid: {
    flexDirection: 'row',
    gap: rs(6),
    marginTop: rs(12),
  },
  reqCard: {
    flex: 1,
    borderRadius: rs(10),
    padding: rs(10),
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  reqTitle: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '700',
    marginTop: rs(4),
    textAlign: 'center',
  },
  reqSub: {
    fontSize: fs(12),
    fontFamily: 'Manrope', fontWeight: '500',
    marginTop: rs(1),
    textAlign: 'center',
  },
});

export default StartClaimScreen;
