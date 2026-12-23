import React, { useCallback, useRef, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'
import { useAppTheme } from '../../../../theme/ThemeContext'

type Props = {
  quantity: number | undefined
  label?: string
  entryTitle?: string
  strictMax?: boolean
  onChange: (quantity: number) => void
  /** Highest quantity allowed (e.g. stock). Omit for no limit. */
  max?: number | null
  disabled?: boolean
}

const QTY_OPTIONS = [1, 2, 3, 4, 5]
const MENU_WIDTH = 96

export default function QtyDropdown({ quantity, onChange, max, disabled, label = 'Qty', entryTitle = 'Enter Quantity', strictMax = false }: Props) {
  const { theme } = useAppTheme()
  const { height, fontScale } = useWindowDimensions()
  const pillRef = useRef<View>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [sheetVisible, setSheetVisible] = useState(false)
  const [qtyInput, setQtyInput] = useState('')

  const limit = max != null && Number.isFinite(max) && max > 0 ? max : Infinity
  const options = QTY_OPTIONS.filter((n) => n <= limit)
  const showMore = limit > QTY_OPTIONS.length

  const invalid = strictMax && !(Number(qtyInput) > 0 && Number(qtyInput) <= limit)
  const menuHeight = 10 + (options.length + Number(showMore)) * (14 + 19 * fontScale)

  const openMenu = useCallback(() => {
    pillRef.current?.measureInWindow((x, y, w, h) => {
      const below = y + h + 4
      const top = below + menuHeight > height && y > menuHeight ? y - menuHeight - 4 : below
      setMenu({ x: Math.max(8, x + w - MENU_WIDTH), y: top })
    })
  }, [height, menuHeight])

  const applyCustomQty = useCallback(() => {
    const parsed = parseInt(qtyInput, 10)
    if (Number.isFinite(parsed) && parsed > 0) onChange(Math.min(parsed, limit))
    setSheetVisible(false)
  }, [limit, onChange, qtyInput])

  return (
    <>
      <View ref={pillRef} collapsable={false}>
        <TouchableOpacity
          activeOpacity={0.8}
          disabled={disabled}
          onPress={openMenu}
          style={[styles.qtyPill, { borderColor: theme.border }, disabled && { opacity: 0.5 }]}
        >
          <Text style={[styles.qtyLabel, { color: theme.text }]}>{label}: {quantity ?? 'Select'}</Text>
          <MaterialCommunityIcons name="menu-down" size={18} color={theme.text} />
        </TouchableOpacity>
      </View>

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
                {options.map((n) => (
                  <TouchableOpacity
                    key={n}
                    style={styles.menuItem}
                    onPress={() => {
                      setMenu(null)
                      onChange(n)
                    }}
                  >
                    <Text style={[styles.menuText, { color: theme.text, fontWeight: n === quantity ? '800' : '500' }]}>{n}</Text>
                  </TouchableOpacity>
                ))}
                {showMore && (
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
                )}
              </View>
            )}
          </View>
        </TouchableWithoutFeedback>
      </Modal>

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
              <Text style={[styles.sheetTitle, { color: theme.text }]}>{entryTitle}</Text>
              <TouchableOpacity onPress={() => setSheetVisible(false)} hitSlop={10}>
                <MaterialCommunityIcons name="close" size={26} color={theme.text} />
              </TouchableOpacity>
            </View>

            <View style={[styles.inputWrap, { borderColor: theme.text }]}>
              <Text style={[styles.inputLabel, { color: theme.secondaryText, backgroundColor: theme.card }]}>{entryTitle}</Text>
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
              <TouchableOpacity disabled={invalid} style={[styles.sheetBtn, styles.applyBtn, invalid && { opacity: 0.45 }]} onPress={applyCustomQty}>
                <Text style={[styles.sheetBtnText, { color: '#FFFFFF' }]}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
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
