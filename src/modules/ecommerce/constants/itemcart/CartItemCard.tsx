import { formatMoney } from '../../utils/formatMoney';
import OfferDetails from '../../../common/order/OfferDetails';
import type { OfferLine } from '../../../common/order/appliedOffer';
import React, { useCallback, useRef, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import { useAppTheme } from '../../../../theme/ThemeContext'

type Props = {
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

const QTY_OPTIONS = [1, 2, 3, 4, 5]
const MENU_WIDTH = 96

export default function CartItemCard({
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
  const pillRef = useRef<View>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [sheetVisible, setSheetVisible] = useState(false)
  const [qtyInput, setQtyInput] = useState('')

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

  const openMenu = useCallback(() => {
    pillRef.current?.measureInWindow((x, y, w, h) => {
      setMenu({ x: Math.max(8, x + w - MENU_WIDTH), y: y + h + 4 })
    })
  }, [])

  const applyCustomQty = useCallback(() => {
    const parsed = parseInt(qtyInput, 10)
    if (Number.isFinite(parsed) && parsed > 0) setQty(parsed)
    setSheetVisible(false)
  }, [qtyInput, setQty])

  const groupBg = isDark ? '#1C1C1F' : '#F1F1F3'

  return (
    <View style={[styles.group, { backgroundColor: groupBg }]}>
      <View style={styles.deliveryRow}>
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
          <View ref={pillRef} collapsable={false}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={openMenu}
              style={[styles.qtyPill, { borderColor: theme.border }]}
            >
              <Text style={[styles.qtyLabel, { color: theme.text }]}>Qty: {quantity}</Text>
              <MaterialCommunityIcons name="menu-down" size={18} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Dropdown */}
      <Modal visible={!!menu} transparent animationType="fade" onRequestClose={() => setMenu(null)}>
        <TouchableWithoutFeedback onPress={() => setMenu(null)}>
          <View style={styles.menuBackdrop}>
            {menu && (
              <View
                style={[
                  styles.menu,
                  { top: menu.y, left: menu.x, backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                {QTY_OPTIONS.map((n) => (
                  <TouchableOpacity
                    key={n}
                    style={styles.menuItem}
                    onPress={() => {
                      setMenu(null)
                      setQty(n)
                    }}
                  >
                    <Text style={[styles.menuText, { color: theme.text, fontWeight: n === quantity ? '800' : '500' }]}>{n}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => {
                    setMenu(null)
                    setQtyInput('')
                    setTimeout(() => setSheetVisible(true), 150)
                  }}
                >
                  <Text style={[styles.menuText, { color: theme.text }]}>More</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Enter quantity sheet */}
      <Modal visible={sheetVisible} transparent animationType="slide" onRequestClose={() => setSheetVisible(false)}>
        <KeyboardAvoidingView
          style={styles.sheetBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableWithoutFeedback onPress={() => setSheetVisible(false)}>
            <View style={styles.sheetDismiss} />
          </TouchableWithoutFeedback>
          <View style={[styles.sheet, { backgroundColor: theme.card }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Enter Quantity</Text>
              <TouchableOpacity onPress={() => setSheetVisible(false)} hitSlop={10}>
                <MaterialCommunityIcons name="close" size={26} color={theme.text} />
              </TouchableOpacity>
            </View>

            <View style={[styles.inputWrap, { borderColor: theme.text }]}>
              <Text style={[styles.inputLabel, { color: theme.secondaryText, backgroundColor: theme.card }]}>Enter Quantity</Text>
              <TextInput
                autoFocus
                keyboardType="number-pad"
                value={qtyInput}
                onChangeText={(v) => setQtyInput(v.replace(/[^0-9]/g, ''))}
                style={[styles.input, { color: theme.text }]}
                maxLength={3}
              />
            </View>

            <View style={styles.sheetButtons}>
              <TouchableOpacity
                style={[styles.sheetBtn, styles.cancelBtn, { borderColor: theme.text }]}
                onPress={() => setSheetVisible(false)}
              >
                <Text style={[styles.sheetBtnText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.sheetBtn, styles.applyBtn]} onPress={applyCustomQty}>
                <Text style={[styles.sheetBtnText, { color: '#FFFFFF' }]}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  group: { marginHorizontal: 14, marginTop: 10, borderRadius: 14, paddingTop: 8, overflow: 'hidden' },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingBottom: 8 },
  deliveryText: { fontSize: 12, fontWeight: '700' },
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
  qtyPill: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 999, paddingLeft: 10, paddingRight: 4, height: 26 },
  qtyLabel: { fontSize: 11.5, fontWeight: '700' },
  menuBackdrop: { flex: 1 },
  menu: {
    position: 'absolute',
    width: MENU_WIDTH,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 4,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  menuItem: { paddingVertical: 7, paddingHorizontal: 14 },
  menuText: { fontSize: 13 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheetDismiss: { flex: 1 },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 28 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sheetTitle: { fontSize: 17, fontWeight: '800' },
  inputWrap: { borderWidth: 1.5, borderRadius: 14, height: 56, justifyContent: 'center', paddingHorizontal: 14 },
  inputLabel: { position: 'absolute', top: -10, left: 12, paddingHorizontal: 4, fontSize: 12, fontWeight: '700' },
  input: { fontSize: 16, fontWeight: '700', padding: 0 },
  sheetButtons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  sheetBtn: { flex: 1, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: { borderWidth: 1.5 },
  applyBtn: { backgroundColor: '#111111' },
  sheetBtnText: { fontSize: 14, fontWeight: '800' },
})
