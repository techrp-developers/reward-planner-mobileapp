import { CartCheck, SelectAll, useCartSelection } from '../../../common/CartSelection'
import { orderSavings } from '../../utils/orderSavings'
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../../utils/formatMoney';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Animated,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  FlatList,
} from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { HomeStackParamList } from '../../navigation/types'

import ProductHeadColor from '../../constants/heading/Poduct_Head_Color'
import CartItemCard from '../../constants/itemcart/CartItemCard'
import BillDetailsCard from '../../constants/itemcart/BillDetailsCard'
// import CouponsSection from '../../constants/coupan/CouponsSection'
import CheckoutSummary from './CheckoutSummary'
import { deleteCartItem, fetchCartItems, fetchCartSummary, updateCartQty } from '../../api/CartApi'
import { getProductImageUrl } from '../../api/ProductApi'
import { fetchAllAddress } from '../../api/AddressApi'
import EmptyCart from '../cart/EmptyCart'
import { useAuth } from '../../../common/auth/context/AuthContext'
import RecommendedProducts from '../Promotion/RecommendedProducts'
import SkeletonBox from '../../../services/component/constant/SkeletonBox'
import {
  addressesQueryKey,
  cartItemsQueryKey,
  cartSummaryQueryKey,
  checkoutPreviewQueryKey,
} from '../../navigation/navigationPerformance'
import { useStickyBottomCTA } from '../../../../bottombar/hooks/useStickyBottomCTA'
import { useAppTheme } from '../../../../theme/ThemeContext'
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'

type Nav = NativeStackNavigationProp<HomeStackParamList>

// const COUPONS = [
//   { id: 1, code: 'RPSLAY200', title: 'Add ₹248 more to avail this offer', subtitle: 'Get Flat ₹200 off' },
//   { id: 2, code: 'RPCC200', title: 'Buy for ₹7777 to avail', subtitle: 'BOB Credit Card Offer' },
// ]

const TEN_MINUTES = 10 * 60 * 1000
const THIRTY_SECONDS = 30 * 1000
const THIRTY_MINUTES = 30 * 60 * 1000

const getCartItems = (cartData: any) => {
  return (
    (Array.isArray(cartData?.items) && cartData.items) ||
    (Array.isArray(cartData?.data?.items) && cartData.data.items) ||
    (Array.isArray(cartData?.cart_items) && cartData.cart_items) ||
    (Array.isArray(cartData?.data?.cart_items) && cartData.data.cart_items) ||
    []
  )
}

type CartRowProps = {
  checkbox: React.ReactNode
  item: any
  navigation: Nav
  goToCheckout: (params?: HomeStackParamList['OrderStepUI']) => void
  onIncrease: (item: any) => void
  onDecrease: (item: any) => void
  onSetQuantity: (item: any, quantity: number) => void
  onRemove: (item: any) => void
}

const deliveryLabel = (item: any) => {
  const d = item?.estimated_delivery_date ? new Date(item.estimated_delivery_date) : new Date(Date.now() + 5 * 86400000)
  const date = isNaN(d.getTime()) ? new Date(Date.now() + 5 * 86400000) : d
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

const CartRow = React.memo(function CartRow({
  checkbox,
  item,
  navigation,
  goToCheckout,
  onIncrease,
  onDecrease,
  onSetQuantity,
  onRemove,
}: CartRowProps) {
  const mrp = Number(item.mrp)
  const price = Number(item.sale_price)
  const discount = Math.max(0, mrp - price)

  return (
    <CartItemCard
      checkbox={checkbox}
      offerLine={item}
      title={item.product_name}
      image={getProductImageUrl(item.image)}
      deliveryText={`Delivery by ${deliveryLabel(item)}`}
      returnText="7 Days Returnable"
      mrp={mrp}
      price={price}
      discountText={`${formatMoney(discount)} off`}
      quantity={item.quantity}
      attributes={item.attributes || item.variant_attributes}
      onPress={() =>
        Number(item?.product_id) > 0 &&
        navigation.navigate('ProductDescription', {
          productId: Number(item.product_id),
          variantId: Number(item.variant_id),
        })
      }
      
      onIncrease={() => onIncrease(item)}
      onDecrease={() => onDecrease(item)}
      onSetQuantity={(qty) => onSetQuantity(item, qty)}
      onRemove={() => onRemove(item)}
    />
  )
})

export default function WithAddress() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<Nav>()
  const stickyCTA = useStickyBottomCTA()
  const { isAuthenticated } = useAuth()
  const queryClient = useQueryClient()
  const pulse = useRef(new Animated.Value(0)).current
  const { theme } = useAppTheme()
  // const [showAllCoupons, setShowAllCoupons] = useState(false)
  const [useRewards, setUseRewards] = useState(true)

  const goToCheckout = useCallback((params?: HomeStackParamList['OrderStepUI']) => {
    const checkoutParams = params ?? { mode: 'cart' as const }

    navigation.navigate('OrderStepUI', checkoutParams)
  }, [navigation])

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    )

    animation.start()
    return () => animation.stop()
  }, [pulse])

  const {
    data: cartData,
    isLoading: isCartLoading,
  } = useQuery({
    queryKey: cartItemsQueryKey,
    queryFn: fetchCartItems,
    enabled: isAuthenticated,
    staleTime: THIRTY_SECONDS,
    gcTime: THIRTY_MINUTES,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  })

  const { data: addressData, isFetching: isAddressFetching } = useQuery({
    queryKey: addressesQueryKey,
    queryFn: fetchAllAddress,
    enabled: isAuthenticated,
    staleTime: TEN_MINUTES,
    gcTime: THIRTY_MINUTES,
  })

  const items = useMemo(() => {
    return getCartItems(cartData)
  }, [cartData])

  const selection = useCartSelection(items.map((item: any) => String(item.cart_item_id)), true)
  const selectedItems = items.filter((item: any) => selection.checked(String(item.cart_item_id)))
  const ids = selectedItems.map((item: any) => Number(item.cart_item_id))
  const validSelection = ids.length > 0 && ids.length <= 100 && ids.every((id: number) => Number.isSafeInteger(id) && id > 0)
  const selectionHeader = <SelectAll selection={selection} total={items.length} />

  const rewardSummaryQuery = useQuery({
    queryKey: [...cartSummaryQueryKey(true), ids],
    queryFn: () => fetchCartSummary(true, ids),
    enabled: isAuthenticated && validSelection,
    staleTime: THIRTY_SECONDS,
    gcTime: THIRTY_MINUTES,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  })

  const noRewardSummaryQuery = useQuery({
    queryKey: [...cartSummaryQueryKey(false), ids],
    queryFn: () => fetchCartSummary(false, ids),
    enabled: isAuthenticated && validSelection && !useRewards,
    staleTime: THIRTY_SECONDS,
    gcTime: THIRTY_MINUTES,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  })

  const activeSummary = useRewards ? rewardSummaryQuery : noRewardSummaryQuery
  const cartSummaryData = useMemo(() => {
    if (useRewards) return rewardSummaryQuery.data
    if (noRewardSummaryQuery.data) return noRewardSummaryQuery.data

    // Keep the cart stable while the first no-reward summary loads. The
    // product total is already known; only reward-derived fields need refresh.
    const current = rewardSummaryQuery.data
    if (!current) return undefined
    return {
      ...current,
      finalPayable: Number(current.cartTotal || 0),
      totalRedeemed: 0,
    }
  }, [noRewardSummaryQuery.data, rewardSummaryQuery.data, useRewards])

  const address = useMemo(() => {
    const list = Array.isArray(addressData?.data) ? addressData.data : []
    return list.find((a: any) => Number(a?.is_default) === 1) || list[0] || null
  }, [addressData?.data])

  const cartSummary = useMemo(() => {
    return {
      cartTotal: Number(cartSummaryData?.cartTotal || 0),
      finalPayable: Number(cartSummaryData?.finalPayable || 0),
      totalRewardEarn: Number(cartSummaryData?.totalRewardEarn || 0),
      totalRedeemed: Number(cartSummaryData?.totalRedeemed || 0),
    }
  }, [cartSummaryData])

  const rewardCoinsAvailable = Math.max(
    0,
    Number(rewardSummaryQuery.data?.totalRedeemed || 0)
  )
  const rewardsEnabled = useRewards && rewardCoinsAvailable > 0
  const checkoutTotal = rewardsEnabled ? cartSummary.finalPayable : cartSummary.cartTotal

  useEffect(() => {
    if (rewardSummaryQuery.data && rewardCoinsAvailable <= 0 && useRewards) {
      setUseRewards(false)
    }
  }, [rewardCoinsAvailable, rewardSummaryQuery.data, useRewards])

  const loading =
    isAuthenticated &&
    ((isCartLoading && !cartData) ||
      (!addressData && isAddressFetching))

  const syncCartAfterMutation = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: cartItemsQueryKey }).catch(() => {
      // Ignore sync failures; optimistic cache is still usable.
    })
    queryClient.invalidateQueries({ queryKey: cartSummaryQueryKey(true) }).catch(() => {
      // Summary will retry on the next query refresh.
    })
    queryClient.invalidateQueries({ queryKey: cartSummaryQueryKey(false) }).catch(() => {
      // Summary will retry on the next query refresh.
    })
    queryClient.invalidateQueries({ queryKey: checkoutPreviewQueryKey({ mode: 'cart', use_rewards: true }) }).catch(() => {
      // Checkout preview should not block cart UI updates.
    })
    queryClient.invalidateQueries({ queryKey: checkoutPreviewQueryKey({ mode: 'cart', use_rewards: false }) }).catch(() => {
      // Checkout preview should not block cart UI updates.
    })
  }, [queryClient])

  const updateQtyMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) =>
      updateCartQty(itemId, quantity),
    onMutate: async ({ itemId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: cartItemsQueryKey })
      const previous = queryClient.getQueryData<any>(cartItemsQueryKey)

      queryClient.setQueryData(cartItemsQueryKey, (old: any) => {
        if (!old) return old
        const oldItems = Array.isArray(old?.items) ? old.items : []
        const nextItems = oldItems.map((it: any) => {
          if (Number(it?.cart_item_id) !== itemId) return it
          const salePrice = Number(it?.sale_price || it?.price || 0)
          return {
            ...it,
            quantity,
            item_total: salePrice * quantity,
          }
        })

        return {
          ...old,
          items: nextItems,
        }
      })

      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(cartItemsQueryKey, context.previous)
      }
    },
    onSuccess: () => {
      syncCartAfterMutation()
    },
  })

  const removeItemMutation = useMutation({
    mutationFn: (itemId: number) => deleteCartItem(itemId),
    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey: cartItemsQueryKey })
      const previous = queryClient.getQueryData<any>(cartItemsQueryKey)

      queryClient.setQueryData(cartItemsQueryKey, (old: any) => {
        if (!old) return old
        const oldItems = Array.isArray(old?.items) ? old.items : []
        return {
          ...old,
          items: oldItems.filter((it: any) => Number(it?.cart_item_id) !== itemId),
        }
      })

      return { previous }
    },
    onError: (_error, _itemId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(cartItemsQueryKey, context.previous)
      }
    },
    onSuccess: () => {
      syncCartAfterMutation()
    },
  })

  const increaseQty = useCallback((item: any) => {
    if (!isAuthenticated) return
    const itemId = Number(item?.cart_item_id)
    const nextQty = Number(item?.quantity || 0) + 1
    if (!itemId || nextQty <= 0) return
    updateQtyMutation.mutate({ itemId, quantity: nextQty })
  }, [isAuthenticated, updateQtyMutation])

  const decreaseQty = useCallback((item: any) => {
    if (!isAuthenticated) return

    const itemId = Number(item?.cart_item_id)
    const currentQty = Number(item?.quantity || 0)
    if (!itemId || currentQty <= 0) return

    if (currentQty <= 1) {
      removeItemMutation.mutate(itemId)
      return
    }

    updateQtyMutation.mutate({ itemId, quantity: currentQty - 1 })
  }, [isAuthenticated, removeItemMutation, updateQtyMutation])

  const setQuantity = useCallback((item: any, quantity: number) => {
    if (!isAuthenticated) return
    const itemId = Number(item?.cart_item_id)
    if (!itemId || quantity <= 0) return
    updateQtyMutation.mutate({ itemId, quantity })
  }, [isAuthenticated, updateQtyMutation])

  const removeItem = useCallback((item: any) => {
    if (!isAuthenticated) return
    const itemId = Number(item?.cart_item_id)
    if (!itemId) return
    removeItemMutation.mutate(itemId)
  }, [isAuthenticated, removeItemMutation])

  const renderItem = useCallback(({ item }: { item: any }) => {
    return (
      <CartRow
        checkbox={
          <CartCheck
            iconOnly
            label={'Select ' + item.product_name}
            checked={selection.checked(String(item.cart_item_id))}
            onPress={() => selection.toggle(String(item.cart_item_id))}
          />
        }
        item={item}
        navigation={navigation}
        goToCheckout={goToCheckout}
        onIncrease={increaseQty}
        onDecrease={decreaseQty}
        onSetQuantity={setQuantity}
        onRemove={removeItem}
      />
    )
  }, [selection, decreaseQty, goToCheckout, increaseQty, navigation, removeItem, setQuantity])

  const keyExtractor = useCallback((item: any, index: number) => {
    return String(item?.cart_item_id ?? item?.id ?? index)
  }, [])

  const totalSavings = orderSavings(selectedItems, rewardsEnabled ? cartSummary.totalRedeemed : 0)

  const savedPill = totalSavings > 0 ? (
    <View style={styles.savedPill}>
      <Text style={styles.savedText}>You saved {formatMoney(totalSavings)}</Text>
    </View>
  ) : null

  const addressHeader = (
    <View style={styles.addressWrap}>
      <View style={styles.addressTop}>
        <MaterialCommunityIcons name="map-marker-outline" size={18} color={theme.text} />
        <Text style={[styles.addressTitle, { color: theme.text }]} numberOfLines={1}>
          Deliver to: {address?.address_type || address?.label || 'Home'}
        </Text>
        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.changeBtn, { backgroundColor: theme.card }]}
          onPress={() => navigation.navigate('AddressSelect')}
        >
          <Text style={[styles.changeText, { color: theme.text }]}>Change</Text>
        </TouchableOpacity>
      </View>
      {!!address && (
        <>
          <Text style={[styles.addressLine, { color: theme.text }]} numberOfLines={2}>
            <Text style={styles.addressName}>{address.contact_name || 'User'}  </Text>
            {[address.address1, address.address2, address.city, address.state].filter(Boolean).join(', ')}
          </Text>
          <Text style={[styles.addressLine, { color: theme.text }]} numberOfLines={1}>
            {[address.contact_phone || address.phone, address.contact_email || address.email].filter(Boolean).join('  •  ')}
          </Text>
        </>
      )}
    </View>
  )

  const footer = useMemo(() => {
    return (
      <>
        {/* <View style={styles.wrapper}>
          <View style={styles.headerRow}>
            <Text style={styles.headerText}>Coupons and Offers</Text>
            <TouchableOpacity onPress={() => setShowAllCoupons(p => !p)}>
              <Text style={styles.viewAllText}>{showAllCoupons ? 'Hide' : 'View All'}</Text>
            </TouchableOpacity>
          </View>
          <CouponsSection coupons={showAllCoupons ? COUPONS : COUPONS.slice(0, 1)} />
        </View> */}

        <BillDetailsCard
          cartTotal={cartSummary.cartTotal}
          finalPayable={cartSummary.finalPayable}
          totalRedeemed={cartSummary.totalRedeemed}
          useRewards={rewardsEnabled}
          onUseRewardsChange={setUseRewards}
          rewardCoinsAvailable={rewardCoinsAvailable}
          showShippingCharges={false}
        />

        <RecommendedProducts />

        <View style={styles.listBottomSpace} />
      </>
    )
  }, [
    cartSummary.cartTotal,
    cartSummary.finalPayable,
    cartSummary.totalRedeemed,
    // showAllCoupons,
    rewardCoinsAvailable,
    rewardsEnabled,
  ])

  if (!loading && items.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <ProductHeadColor title="Review Order" showSearch={false} onBackPress={() => navigation.goBack()} />
        <EmptyCart onBrowse={() => navigation.navigate('Home')} />
      </View>
    )
  }

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <ProductHeadColor title="Review Order" showSearch={false} onBackPress={() => navigation.goBack()} />
        <ScrollView contentContainerStyle={[styles.skeletonScrollContent, { paddingBottom: stickyCTA.scrollContentPaddingBottom, backgroundColor: theme.background }]}>
          <SkeletonBox pulse={pulse} width="100%" height={98} borderRadius={14} />
          <SkeletonBox pulse={pulse} width="100%" height={118} borderRadius={14} style={styles.skeletonGap} />
          <SkeletonBox pulse={pulse} width="100%" height={118} borderRadius={14} style={styles.skeletonGap} />
          <SkeletonBox pulse={pulse} width="100%" height={132} borderRadius={14} style={styles.skeletonGap} />
          <SkeletonBox pulse={pulse} width="100%" height={56} borderRadius={14} style={styles.skeletonGapLg} />
        </ScrollView>
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ProductHeadColor title="Review Order" showSearch={false} rightContent={savedPill} onBackPress={() => navigation.goBack()} />

      <FlatList
        data={items}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={<View>{addressHeader}{selectionHeader}</View>}
        ListFooterComponent={validSelection && activeSummary.isError ? (
          <TouchableOpacity onPress={() => activeSummary.refetch()}>
            <Text style={{ color: theme.text, padding: 16 }}>Could not load totals. Tap to retry.</Text>
          </TouchableOpacity>
        ) : validSelection && activeSummary.data ? footer : null}
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: stickyCTA.scrollContentPaddingBottom, backgroundColor: theme.background }]}
        removeClippedSubviews={true}
        windowSize={7}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        updateCellsBatchingPeriod={60}
        showsVerticalScrollIndicator={false}
      />

      <CheckoutSummary
        total={checkoutTotal}
        earnText={cartSummary.totalRewardEarn > 0 ? `You'll earn ${cartSummary.totalRewardEarn} Reward Points (1 RP = ₹1)` : undefined}
        disabled={!validSelection || !activeSummary.data || activeSummary.isFetching || activeSummary.isError}
        onProceedToBuy={() => goToCheckout({ mode: 'cart', cart_item_ids: ids, use_rewards: rewardsEnabled })}
        bottomOffset={0}
        onLayout={stickyCTA.onCtaLayout}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  scrollContent: { paddingBottom: 24 },
  wrapper: { paddingHorizontal: 14, marginTop: 10 },
  skeletonScrollContent: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 24 },
  skeletonGap: { marginTop: 14 },
  skeletonGapLg: { marginTop: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  headerText: { fontSize: 15, fontWeight: '600', color: '#111' },
  viewAllText: { fontSize: 14, fontWeight: '600', color: '#3585FF' },
  listBottomSpace: { height: 12 },
  savedPill: { backgroundColor: '#D7F5DE', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3 },
  savedText: { color: '#15803D', fontSize: 11, fontWeight: '800' },
  addressWrap: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 2, gap: 4 },
  addressTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addressTitle: { flex: 1, fontSize: 14, fontWeight: '800' },
  changeBtn: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  changeText: { fontSize: 11.5, fontWeight: '700' },
  addressLine: { fontSize: 11, fontWeight: '500' },
  addressName: { fontWeight: '800' },
})
