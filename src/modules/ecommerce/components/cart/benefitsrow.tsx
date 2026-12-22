import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useOrderDetailColors } from '../../../common/order/useOrderDetailColors';
import { deliveryWindow, productPolicy, type ProductPolicy } from './productPolicy';

export default function BenefitsRow({ product }: { product: ProductPolicy }) {
  const theme = useOrderDetailColors();
  const [active, setActive] = useState<number | null>(null);
  const { windowDays, canReturn, canReplace, openBox, videoRequired } = productPolicy(product);
  const estimate = deliveryWindow(product);
  const deadline = windowDays === 1 ? '1 day' : windowDays + ' days';
  const benefits = [
    {
      icon: 'refresh',
      label: canReturn ? windowDays + '-day return' : 'No returns',
      detail: canReturn
        ? 'Request a return from My Orders within ' + deadline + ' of delivery. Explain the reason for the return. A video is optional.'
        : 'This item is not eligible for a return.',
    },
    {
      icon: 'swap-horizontal',
      label: canReplace ? 'Replacement available' : 'No replacement',
      detail: canReplace
        ? 'Open My Orders, select this item and choose Replace within ' + deadline + ' of delivery. Describe the issue before submitting your request.'
        : 'This item is not eligible for replacement.',
    },
    {
      icon: 'truck-outline',
      label: openBox ? 'Open-box delivery' : estimate?.label ?? 'Delivery',
      detail: estimate
        ? 'Estimated delivery: ' + estimate.label + '.'
        : 'A delivery estimate is not available for this product yet.',
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {benefits.map(({ icon, label }, index) => {
          const expanded = active === index;
          const color = expanded ? theme.card : theme.text;
          return (
            <Pressable
              key={icon}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => setActive(expanded ? null : index)}
              style={[styles.tile, { backgroundColor: expanded ? theme.text : theme.card, borderColor: theme.border }]}
            >
              <MaterialCommunityIcons name={icon} size={22} color={color} />
              <Text style={[styles.label, { color }]}>{label}</Text>
              <MaterialCommunityIcons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={color} />
            </Pressable>
          );
        })}
      </View>
      {(active !== null || videoRequired || openBox) && (
        <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {active !== null && <Text style={[styles.body, { color: theme.text }]}>{benefits[active].detail}</Text>}
          {openBox && (
            <View>
              <Text style={[styles.heading, { color: theme.text }]}>Open-box delivery</Text>
              <Text style={[styles.body, { color: theme.secondaryText }]}>
                Check the item and its contents with the delivery agent before accepting it.
              </Text>
            </View>
          )}
          {videoRequired && (
            <View>
              <Text style={[styles.heading, { color: theme.text }]}>Damage video required for replacement</Text>
              {active === 1 && (
                <Text style={[styles.body, { color: theme.secondaryText }]}>
                  Record the product and show the damage clearly. Attach the video to your replacement request. Use MP4, MOV or WebM, up to 50 MB.
                </Text>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginHorizontal: 14, marginTop: 14, gap: 10 },
  row: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'space-between', gap: 6, borderWidth: 1, borderRadius: 14 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600', textAlign: 'center' },
  panel: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 12 },
  heading: { fontSize: 13, fontWeight: '700', lineHeight: 19 },
  body: { fontSize: 13, lineHeight: 19 },
});
