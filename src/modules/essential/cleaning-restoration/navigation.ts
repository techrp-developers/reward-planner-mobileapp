import type { CatalogueItem } from './api/cleaningRestorationAPI';

export type CleaningRestorationParamList = {
  CleaningRestorationCategories: { providerId?: string; providerName: string };
  CleaningRestorationComingSoon: { providerName: string; availability: 'unavailable' | 'could-not-check' } | undefined;
  CleaningRestorationEnquiry: { providerId: string; providerName: string; serviceType: CatalogueItem; category: CatalogueItem };
  CleaningRestorationConfirmation: { enquiryNo: string; serviceType: CatalogueItem; category: CatalogueItem };
  CleaningRestorationEnquiries: undefined;
  CleaningRestorationEnquiryDetail: { enquiryId: string };
};
