import React from 'react';
import CategoryCheckupListView, {
  type CategoryCheckupCardItem,
} from './CategoryCheckupListView';

const MEN_CHECKUP_ITEMS: CategoryCheckupCardItem[] = [
  {
    id: 'men-advanced',
    title: 'Men Health Checkup- Advanced',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 4948,
    discountText: '68%off',
    price: 1599,
    rpValue: 1400,
  },
  {
    id: 'men-comprehensive',
    title: 'Men Health Checkup- Comprehensive',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'men-ultra-male',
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
    id: 'men-senior-male',
    title: 'Senior Citizen Checkup- Male',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'men-cancer-male',
    title: 'Cancer Screening Profile- Male',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'men-hairfall-male',
    title: 'Hair Fall Checkup- Male',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'men-testosterone',
    title: 'Testosterone - Total',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
];

export default function MenCheckupScreen() {
  return <CategoryCheckupListView title="Men" items={MEN_CHECKUP_ITEMS} />;
}
