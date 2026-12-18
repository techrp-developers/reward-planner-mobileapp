import type { CatalogueItem } from './api/cleaningRestorationAPI';

export type CleaningRestorationParamList = {
  // Entry screen. Without a provider it uses the first one accepting enquiries.
  CleaningRestorationCategories: {
    providerId?: string;
    providerName?: string;
    serviceType?: CatalogueItem;
  } | undefined;
  CleaningRestorationComingSoon: { providerName: string; availability: 'unavailable' | 'could-not-check' } | undefined;
  CleaningRestorationEnquiry: {
    providerId: string;
    providerName: string;
    serviceType: CatalogueItem;
    category?: CatalogueItem;
    categories?: CatalogueItem[];
  };
  CleaningRestorationConfirmation: {
    enquiryNo: string;
    serviceType: CatalogueItem;
    category?: CatalogueItem;
    categories?: CatalogueItem[];
    enquiryId?: string;
    status?: string;
    providerName?: string;
  };
  CleaningRestorationEnquiries: undefined;
  CleaningRestorationEnquiryDetail: { enquiryId: string };
};
