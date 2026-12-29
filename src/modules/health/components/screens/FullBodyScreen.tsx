import React from 'react';
import CategoryCheckupListView, {
  type CategoryCheckupCardItem,
} from './CategoryCheckupListView';

const FULL_BODY_ITEMS: CategoryCheckupCardItem[] = [
  {
    id: 'fb-essential',
    title: 'Full Body Checkup- Essential',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 4948,
    discountText: '68%off',
    price: 1599,
    rpValue: 1400,
  },
  {
    id: 'fb-complete',
    title: 'Full Body Checkup- Complete',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'fb-ultra-male',
    title: 'Ultra Full Body Checkup- Male',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 10998,
    discountText: '75%off',
    price: 2699,
    rpValue: 1400,
  },
  {
    id: 'fb-ultra-female',
    title: 'Ultra Full Body Checkup- Female',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 10998,
    discountText: '75%off',
    price: 2699,
    rpValue: 1400,
  },
  {
    id: 'fb-advanced',
    title: 'Full Body Checkup - Advanced',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'fb-comprehensive',
    title: 'Full Body Checkup - Comprehensive',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'fb-basic',
    title: 'Full Body Checkup - Basic',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
];

export default function FullBodyScreen() {
  return <CategoryCheckupListView title="Full Body" items={FULL_BODY_ITEMS} />;
}
