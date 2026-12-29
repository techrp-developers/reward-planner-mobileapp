import { useTranslation } from 'react-i18next';
import { formatMoney } from '../../utils/formatMoney';
import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { HomeStackParamList } from '../../navigation/types'
import StickyBottomCTA from '../../../../bottombar/StickyBottomCTA'
import { useStickyBottomCTA } from '../../../../bottombar/hooks/useStickyBottomCTA'
import { useAppTheme } from '../../../../theme/ThemeContext'

type Nav = NativeStackNavigationProp<HomeStackParamList>

type Props = {
  disabled?: boolean
  address?: any
  total: number
  count?: number
  earnText?: string
  onProceedToBuy?: () => void
  wrapperPaddingBottom?: number
  bottomOffset?: number
  onLayout?: ReturnType<typeof useStickyBottomCTA>['onCtaLayout']
}

export default function CheckoutSummary({
  disabled = false,
  total,
  earnText,
  onProceedToBuy,
  wrapperPaddingBottom = 16,
  bottomOffset,
  onLayout,
}: Props) {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<Nav>()
  const autoSticky = useStickyBottomCTA()
  const { theme } = useAppTheme()
  const resolvedBottomOffset = bottomOffset ?? autoSticky.bottomOffset
  const resolvedOnLayout = onLayout ?? autoSticky.onCtaLayout
  
  return (
    <StickyBottomCTA bottomOffset={resolvedBottomOffset} onLayout={resolvedOnLayout}>
      {!!earnText && (
        <View style={styles.earnStrip}>
          <MaterialCommunityIcons name="star-circle" size={14} color="#B7791F" />
          <Text style={styles.earnText} numberOfLines={1}>{earnText}</Text>
        </View>
      )}
      <View style={[styles.wrapper, { paddingBottom: wrapperPaddingBottom, backgroundColor: theme.card, borderTopColor: theme.border }]}>
        <View style={styles.bottomBar}>
          <View>
            <Text style={[styles.items, { color: theme.secondaryText }]}>Amount to pay</Text>
            <Text style={[styles.price, { color: theme.text }]}>{formatMoney(total)}</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.9}
            disabled={disabled}
            style={[styles.button, disabled && { opacity: 0.45 }]}
            onPress={() => (onProceedToBuy ? onProceedToBuy() : navigation.navigate('OrderStepUI'))}
          >
            <Text style={styles.buttonText}>Proceed to Pay</Text>
          </TouchableOpacity>
        </View>
      </View>
    </StickyBottomCTA>
  )
}

const styles = StyleSheet.create({
  earnStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#FBE9A6',
    paddingVertical: 6,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  earnText: { fontSize: 11, fontWeight: '700', color: '#3B2F0B' },
  wrapper: {
    paddingHorizontal: 14,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: { fontSize: 19, fontWeight: '800' },
  items: { fontSize: 11.5, fontWeight: '600' },
  button: {
    height: 42,
    paddingHorizontal: 28,
    borderRadius: 999,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
})
