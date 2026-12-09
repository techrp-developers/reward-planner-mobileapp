import React from 'react';
import CategoryCheckupListView, {
  type CategoryCheckupCardItem,
} from './CategoryCheckupListView';

const SEXUAL_CHECKUP_ITEMS: CategoryCheckupCardItem[] = [
  {
    id: 'sexual-std-essential',
    title: 'STD Test Checkup - Essential',
    metaMode: 'includes',
    includesText: '71 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 4948,
    discountText: '68%off',
    price: 1599,
    rpValue: 1400,
  },
  {
    id: 'sexual-std-comprehensive',
    title: 'STD Test Checkup - Comprehensive',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'sexual-std-advanced',
    title: 'STD Test Checkup - Advanced',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 10998,
    discountText: '75%off',
    price: 2699,
    rpValue: 1400,
  },
];

export default function SexualCheckupScreen() {
  return <CategoryCheckupListView title="Sexual" items={SEXUAL_CHECKUP_ITEMS} />;
}
