import EmployeeAds from '../../ads/EmployeeAds';
import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import RechargeBill from '../component/home/ReachargeBill';
import { useBbpsTheme } from '../utils/useBbpsTheme';
import PromotionalBanner from '../../ecommerce/components/home/PromotionalBanner';
import { useNavbarScroll } from '../../../navbar/NavbarScrollContext';
import BBPSSafeAreaView from '../constatnt/BBPSSafeAreaView';

function HomePageComponent() {
  const { colors } = useBbpsTheme();
  const { onScroll, headerHeight } = useNavbarScroll();

  return (
    <BBPSSafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: headerHeight }]}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {/* Payment-module CMS content (fetchResolvedZones("payment")) — both
            components render null when their CMS entry is null/absent. */}
        <PromotionalBanner module="payment" />
        <RechargeBill />
        <EmployeeAds placement="recharge" topInset={headerHeight} />
      </Animated.ScrollView>
    </BBPSSafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 24,
  },
});

export default React.memo(HomePageComponent);
