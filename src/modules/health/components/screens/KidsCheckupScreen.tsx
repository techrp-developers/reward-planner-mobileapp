import React from 'react';
import CategoryCheckupListView, {
  type CategoryCheckupCardItem,
} from './CategoryCheckupListView';

const KIDS_CHECKUP_ITEMS: CategoryCheckupCardItem[] = [
  {
    id: 'kids-essential',
    title: "Children's Checkup - Essential for Kids",
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 4948,
    discountText: '68%off',
    price: 1599,
    rpValue: 1400,
  },
  {
    id: 'kids-advanced',
    title: "Children's Checkup- Advanced for Kids",
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'kids-child-allergy',
    title: 'Child Allergy Panel(Immunocap)',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 10998,
    discountText: '75%off',
    price: 2699,
    rpValue: 1400,
  },
  {
    id: 'kids-infant-allergy',
    title: 'Infant Allergy Panel(Immunocap)',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'kids-cbc',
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
    id: 'kids-hb',
    title: 'Haemoglobin (Hb)',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'kids-vitd',
    title: 'Vitamin D, Total',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
];

export default function KidsCheckupScreen() {
  return <CategoryCheckupListView title="Kids" items={KIDS_CHECKUP_ITEMS} />;
}
