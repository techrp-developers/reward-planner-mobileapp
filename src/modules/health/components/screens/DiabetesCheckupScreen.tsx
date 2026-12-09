import React from 'react';
import CategoryCheckupListView, {
  type CategoryCheckupCardItem,
} from './CategoryCheckupListView';

const DIABETES_CHECKUP_ITEMS: CategoryCheckupCardItem[] = [
  {
    id: 'diabetes-care-advanced',
    title: 'Diabetes Care Checkup - Advanced',
    metaMode: 'includes',
    includesText: '71 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 4948,
    discountText: '68%off',
    price: 1599,
    rpValue: 1400,
  },
  {
    id: 'diabetes-care-essential',
    title: 'Diabetes Care Checkup - Essential',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 14548,
    discountText: '74%off',
    price: 3799,
    rpValue: 1400,
  },
  {
    id: 'diabetes-glp1-weight',
    title: 'GLP-1 Weight Management Checkup',
    metaMode: 'includes',
    includesText: '103 Parameters',
    reportsIn: '12 HOURS',
    originalPrice: 10998,
    discountText: '75%off',
    price: 2699,
    rpValue: 1400,
  },
];

export default function DiabetesCheckupScreen() {
  return <CategoryCheckupListView title="Diabetes" items={DIABETES_CHECKUP_ITEMS} />;
}
