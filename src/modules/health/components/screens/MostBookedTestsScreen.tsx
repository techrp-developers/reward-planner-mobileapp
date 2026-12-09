import React from 'react';
import CategoryCheckupListView, {
  type CategoryCheckupCardItem,
} from './CategoryCheckupListView';

const MOST_BOOKED_TESTS_ITEMS: CategoryCheckupCardItem[] = [
  {
    id: 'mbt-hba1c',
    title: 'Glycosylated Haemoglobin (HbA1c)',
    metaMode: 'includes',
    includesText: '71 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 4948,
    discountText: '68%off',
    price: 1599,
    rpValue: 1400,
  },
  {
    id: 'mbt-tft',
    title: 'Thyroid Function Test (TFT)',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'mbt-vit-b12',
    title: 'Vitamin B12',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 10998,
    discountText: '75%off',
    price: 2699,
    rpValue: 1400,
  },
  {
    id: 'mbt-vit-d',
    title: 'Vitamin D, Total',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'mbt-cbc',
    title: 'Complete Blood Count (CBC)',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'mbt-lft',
    title: 'Liver Function Test(LFT)',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'mbt-urine',
    title: 'Urine Complete Analysis',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
];

export default function MostBookedTestsScreen() {
  return (
    <CategoryCheckupListView
      title="Most Booked Test"
      items={MOST_BOOKED_TESTS_ITEMS}
    />
  );
}
