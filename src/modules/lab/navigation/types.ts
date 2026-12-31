import type { LabWidgetType } from '../api/labApi';

export type LabStackParamList = {
  LabWidget:
    | {
        title?: string;
        widgetType?: LabWidgetType;
        configId?: number;
        flags?: string[];
        addressId?: number;
        otpOnly?: boolean;
        requirePreVerified?: boolean;
      }
    | undefined;
  HealthHome: undefined;
};
