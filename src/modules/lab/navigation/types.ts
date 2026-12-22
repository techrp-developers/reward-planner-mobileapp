export type LabStackParamList = {
  LabWidget:
    | {
        title?: string;
        flags?: string[];
        addressId?: number;
        otpOnly?: boolean;
        requirePreVerified?: boolean;
      }
    | undefined;
};
