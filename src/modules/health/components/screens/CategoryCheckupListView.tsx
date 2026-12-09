import React, { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import type {
  FullBodyPackageRouteItem,
  HealthStackParamList,
} from '../../navigation/types';

type NavigationProp = NativeStackNavigationProp<HealthStackParamList>;

export interface CategoryCheckupCardItem {
  id: string;
  title: string;
  metaMode: 'rp' | 'includes';
  rpPriceText?: string;
  includesText?: string;
  reportsIn: string;
  originalPrice: number;
  discountText: string;
  price: number;
  rpValue?: number;
}

interface CategoryCheckupListViewProps {
  title: string;
  items: CategoryCheckupCardItem[];
}

/**
 * Shared checkup category list view matching the category checkup screens
 * (Full Body, Men, Women, Kids) with package cards, add-to-cart toggles,
 * and sticky cart proceed bar.
 */
export default function CategoryCheckupListView({
  title,
  items,
}: CategoryCheckupListViewProps) {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const [cartIds, setCartIds] = useState<string[]>([]);

  const handleToggleCart = useCallback((id: string) => {
    setCartIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id],
    );
  }, []);

  const handleOpenDetails = useCallback(
    (item: CategoryCheckupCardItem) => {
      const pkg: FullBodyPackageRouteItem = {
        id: 'comprehensive',
        headerTitle: title,
        title: item.title,
        includedLabel:
          item.metaMode === 'includes' && item.includesText
            ? `${item.includesText} included`
            : 'Comprehensive health screening',
        containsLabel:
          item.metaMode === 'includes' && item.includesText
            ? `Contains ${item.includesText}`
            : `Reports in ${item.reportsIn}`,
        price: item.price,
        originalPrice: item.originalPrice,
        rpPrice: item.rpValue ?? 1400,
        discountBadge: item.discountText,
        description: `${item.title} helps evaluate your key health biomarkers with fast digital reporting in ${item.reportsIn.toLowerCase()}.`,
        reasons: [
          'Preventive health evaluation tailored to your profile.',
          `Fast and accurate laboratory reporting within ${item.reportsIn.toLowerCase()}.`,
          'Free home sample collection by certified phlebotomists.',
        ],
      };
      navigation.navigate('FullBodyDetailsScreen', { pkg });
    },
    [navigation, title],
  );

  const cartSummary = useMemo(() => {
    const selected = items.filter(item => cartIds.includes(item.id));
    const total = selected.reduce((sum, item) => sum + item.price, 0);
    return { count: selected.length, total };
  }, [cartIds, items]);

  const handleProceedCart = useCallback(() => {
    const counts: Record<string, number> = {};
    const customDefs: Record<
      string,
      {
        id: string;
        title: string;
        reportTimeText: string;
        reportHrs: string;
        price: number;
        originalPrice: number;
      }
    > = {};
    items
      .filter(item => cartIds.includes(item.id))
      .forEach(item => {
        counts[item.id] = 1;
        customDefs[item.id] = {
          id: item.id,
          title: item.title,
          reportTimeText: 'Report in ',
          reportHrs: item.reportsIn.toLowerCase(),
          price: item.price,
          originalPrice: item.originalPrice,
        };
      });
    navigation.navigate('BookAppointment', {
      cartItems: cartIds,
      patientCounts: counts,
      customTestDefs: customDefs,
    });
  }, [cartIds, items, navigation]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* White Header matching design */}
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.78}
          style={styles.backCircleBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <MaterialCommunityIcons name="chevron-left" size={22} color="#111827" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>{title}</Text>
      </View>

      {/* Grey List Canvas */}
      <ScrollView
        style={styles.listCanvas}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingBottom:
              cartSummary.count > 0
                ? 96 + insets.bottom
                : Math.max(24, insets.bottom + 16),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {items.map(item => {
          const isAdded = cartIds.includes(item.id);
          const isRpMode = item.metaMode === 'rp';
          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.94}
              style={styles.card}
              onPress={() => handleOpenDetails(item)}
            >
              <Text style={styles.cardTitle}>{item.title}</Text>

              <View style={styles.metaRow}>
                <View style={styles.metaCol}>
                  <MaterialCommunityIcons
                    name={isRpMode ? 'gift-outline' : 'dna'}
                    size={22}
                    color="#111827"
                  />
                  <View>
                    <Text style={styles.metaLabel}>
                      {isRpMode ? 'RP PRICE' : 'INCLUDES'}
                    </Text>
                    <Text style={styles.metaValue}>
                      {isRpMode ? item.rpPriceText : item.includesText}
                    </Text>
                  </View>
                </View>

                <View style={styles.metaCol}>
                  <MaterialCommunityIcons
                    name="file-document-outline"
                    size={22}
                    color="#111827"
                  />
                  <View>
                    <Text style={styles.metaLabel}>REPORTS IN</Text>
                    <Text style={styles.metaValue}>{item.reportsIn}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.priceFooter}>
                <View>
                  <View style={styles.oldPriceRow}>
                    <Text style={styles.oldPrice}>₹{item.originalPrice}</Text>
                    <View style={styles.discountPill}>
                      <Text style={styles.discountText}>{item.discountText}</Text>
                    </View>
                  </View>
                  <Text style={styles.newPrice}>₹{item.price}</Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.addBtn}
                  onPress={() => handleToggleCart(item.id)}
                >
                  <MaterialCommunityIcons
                    name={isAdded ? 'check' : 'plus'}
                    size={17}
                    color="#FFFFFF"
                  />
                  <Text style={styles.addBtnText}>
                    {isAdded ? 'Added' : 'Add'}
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {cartSummary.count > 0 && (
        <View
          style={[
            styles.stickyCartBar,
            { paddingBottom: Math.max(12, insets.bottom + 8) },
          ]}
        >
          <View>
            <Text style={styles.stickyCartLabel}>
              {cartSummary.count} {cartSummary.count === 1 ? 'package' : 'packages'} selected
            </Text>
            <Text style={styles.stickyCartTotal}>₹{cartSummary.total}</Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.stickyCartBtn}
            onPress={handleProceedCart}
          >
            <Text style={styles.stickyCartBtnText}>View Cart</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
  },
  backCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginTop: 14,
  },
  listCanvas: {
    flex: 1,
    backgroundColor: '#CECFD2',
  },
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    gap: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingRight: 16,
  },
  metaCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  metaLabel: {
    fontSize: 10.5,
    fontWeight: '500',
    color: '#4B5563',
    letterSpacing: 0.3,
  },
  metaValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#111827',
    marginTop: 1,
  },
  priceFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F4F6',
    borderRadius: 28,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 16,
  },
  oldPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  oldPrice: {
    fontSize: 12.5,
    color: '#4B5563',
    textDecorationLine: 'line-through',
  },
  discountPill: {
    backgroundColor: '#A7D7B8',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  discountText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#14532D',
  },
  newPrice: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#00838F',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 9,
    shadowColor: '#00838F',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.14,
    shadowRadius: 3,
    elevation: 2,
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stickyCartBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stickyCartLabel: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  stickyCartTotal: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  stickyCartBtn: {
    backgroundColor: '#00838F',
    borderRadius: 10,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  stickyCartBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
