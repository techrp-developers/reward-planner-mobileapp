export type AuthStackParamList = {
  Login: undefined;
  LoginOTP: {
    identifier: string;
    resendAvailableAt?: number;
  };
};
