import React from 'react';
import CategoryCheckupListView, {
  type CategoryCheckupCardItem,
} from './CategoryCheckupListView';

const WOMEN_CHECKUP_ITEMS: CategoryCheckupCardItem[] = [
  {
    id: 'women-essential',
    title: 'Women Health Checkup- Essential',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 4948,
    discountText: '68%off',
    price: 1599,
    rpValue: 1400,
  },
  {
    id: 'women-comprehensive',
    title: 'Women Health Checkup- Comprehensive',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'women-advanced',
    title: 'Women Health Checkup- Advanced',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 10998,
    discountText: '75%off',
    price: 2699,
    rpValue: 1400,
  },
  {
    id: 'women-ultra-female',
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
    id: 'women-senior-female',
    title: 'Senior Checkup- Female',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'women-pcod',
    title: 'PCOD Screening- Comprehensive',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'women-cancer-female',
    title: 'Cancer Screening Profile- Female',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
];

export default function WomenCheckupScreen() {
  return <CategoryCheckupListView title="Women" items={WOMEN_CHECKUP_ITEMS} />;
}
