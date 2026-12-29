import React from 'react';
import CategoryCheckupListView, {
  type CategoryCheckupCardItem,
} from './CategoryCheckupListView';

const SENIORS_CHECKUP_ITEMS: CategoryCheckupCardItem[] = [
  {
    id: 'seniors-female',
    title: 'Senior Citizen Checkup - Female',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 4948,
    discountText: '68%off',
    price: 1599,
    rpValue: 1400,
  },
  {
    id: 'seniors-male',
    title: 'Senior Citizen Checkup - Male',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'seniors-heart',
    title: 'Heart Health Checkup',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 10998,
    discountText: '75%off',
    price: 2699,
    rpValue: 1400,
  },
  {
    id: 'seniors-diabetes-adv',
    title: 'Diabetes Care Checkup - Advanced',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'seniors-hba1c',
    title: 'Glycosylated Haemoglobin (HbA1c)',
    metaMode: 'rp',
    rpPriceText: '₹1400',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'seniors-lipid',
    title: 'Lipid Profile',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'seniors-kft',
    title: 'Kidney Function Test with Electrolytes',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
];

export default function SeniorsCheckupScreen() {
  return <CategoryCheckupListView title="Seniors" items={SENIORS_CHECKUP_ITEMS} />;
}
