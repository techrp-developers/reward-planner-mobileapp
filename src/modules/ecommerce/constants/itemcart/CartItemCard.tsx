import { formatMoney } from '../../utils/formatMoney';
import OfferDetails from '../../../common/order/OfferDetails';
import type { OfferLine } from '../../../common/order/appliedOffer';
import React, { useCallback } from 'react'
import QtyDropdown from './QtyDropdown'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import { useAppTheme } from '../../../../theme/ThemeContext'

type Props = {
  checkbox?: React.ReactNode
  offerLine?: OfferLine
  title: string
  image: string
  deliveryText: string
  returnText?: string
  mrp: number
  price: number
  discountText?: string
  quantity: number
  attributes?: Record<string, string>
  onIncrease?: () => void
  onDecrease?: () => void
  onSetQuantity?: (quantity: number) => void
  onRemove?: () => void
  onBuyNow?: () => void
  onPress?: () => void
}

export default function CartItemCard({
  checkbox,
  offerLine,
  title,
  image,
  deliveryText,
  mrp,
  price,
  quantity,
  attributes,
  onIncrease,
  onDecrease,
  onSetQuantity,
  onRemove,
  onPress,
}: Props) {
  const { isDark, theme } = useAppTheme()

  const discountPct = mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0
  const subtitle = attributes
    ? Object.values(attributes)
        .filter((value) => value != null && String(value).trim())
        .join('  •  ')
    : ''

  const setQty = useCallback(
    (next: number) => {
      if (next === quantity) return
      if (onSetQuantity) {
        onSetQuantity(next)
        return
      }
      // Fallback: step one by one when no direct setter is supplied.
      const diff = next - quantity
      for (let i = 0; i < Math.abs(diff); i += 1) {
        if (diff > 0) onIncrease?.()
        else onDecrease?.()
      }
    },
    [onDecrease, onIncrease, onSetQuantity, quantity]
  )

  const groupBg = isDark ? '#1C1C1F' : '#F1F1F3'

  return (
    <View style={[styles.group, { backgroundColor: groupBg }]}>
      {checkbox}
      <View style={[styles.deliveryRow, checkbox ? { paddingRight: 46, minHeight: 36 } : null]}>
        <MaterialCommunityIcons name="truck-fast-outline" size={16} color="#E8871E" />
        <Text style={[styles.deliveryText, { color: theme.text }]}>{deliveryText}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <TouchableOpacity style={styles.row} activeOpacity={0.85} onPress={onPress}>
          <View style={[styles.imageWrap, { backgroundColor: isDark ? '#18181B' : '#F3F4F6' }]}>
            {image ? (
              <Image source={{ uri: image }} style={styles.image} />
            ) : (
              <MaterialCommunityIcons name="image-outline" size={26} color={theme.secondaryText} />
            )}
          </View>

          <View style={styles.info}>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>{title}</Text>
              <TouchableOpacity
                onPress={onRemove}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Remove item"
              >
                <MaterialCommunityIcons name="trash-can-outline" size={18} color={theme.text} />
              </TouchableOpacity>
            </View>

            {!!subtitle && (
              <Text style={[styles.subtitle, { color: theme.secondaryText }]} numberOfLines={1}>{subtitle}</Text>
            )}

            <View style={styles.priceRow}>
              <Text style={[styles.price, { color: theme.text }]}>{formatMoney(price)}</Text>
              {discountPct > 0 && (
                <>
                  <Text style={[styles.mrp, { color: theme.secondaryText }]}>{formatMoney(mrp)}</Text>
                  <Text style={styles.discount}>{discountPct}% Off</Text>
                </>
              )}
            </View>

            {offerLine && <OfferDetails item={offerLine} />}
          </View>
        </TouchableOpacity>

        <View style={styles.qtyRow}>
          <QtyDropdown quantity={quantity} onChange={setQty} />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  group: { marginHorizontal: 14, marginTop: 10, borderRadius: 14, paddingTop: 8, overflow: 'hidden' },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingBottom: 8 },
  deliveryText: { flexShrink: 1, fontSize: 12, fontWeight: '700' },
  card: { borderRadius: 12, padding: 10, margin: 5, marginTop: 0 },
  row: { flexDirection: 'row' },
  imageWrap: { width: 68, height: 68, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  image: { width: 58, height: 58, resizeMode: 'contain' },
  info: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 13, fontWeight: '700', lineHeight: 17 },
  subtitle: { fontSize: 11, fontWeight: '500', marginTop: 2 },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 5 },
  price: { fontSize: 15, fontWeight: '800' },
  mrp: { fontSize: 11.5, fontWeight: '600', textDecorationLine: 'line-through' },
  discount: { fontSize: 11.5, fontWeight: '700', color: '#16A34A' },
  qtyRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 6 },
})
