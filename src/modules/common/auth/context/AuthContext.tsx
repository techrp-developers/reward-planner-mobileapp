import { normalizeAuthUser } from '../utils/normalizeAuthUser';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";
import axios from "axios";
import DeviceInfo from "react-native-device-info";
import api, { API_BASE_URL, setSessionHandlers } from "../api/axios";
import { clearAuthToken, persistAuthToken } from "../api/AuthAPI";
import { fetchTermsStatus } from "../../../ecommerce/api/TermsConditionAPI";
import { isTokenExpiringSoon } from "../utils/jwtUtils";
import { secureDeleteItem, secureGetItem, secureSetItem } from "../services/secureStorage";
import { chatSocket } from "../../../chat/services/chatSocket";
import { getPushTokenForLogout } from "../../notifications/pushRegistration";
import { resetPushSession } from "../../notifications/pushSession";
import { clearBookingSession } from "../../../services/utils/bookingSession";
import { SERVICE_PRIVATE_QUERY_ROOTS } from "../../../services/constant/queryKeys";
import { queryClient } from "../../../../query/queryClient";
import { changeOfferSession } from "../../../ads/employeeOffersApi";
import { EMPLOYEE_OFFERS_QUERY_ROOT } from "../../../ads/queryKeys";
import { setActiveAuthUserId } from "../utils/activeUserId";

const REFRESH_TOKEN_KEY = "@rewardsplanners_refresh_token";
const DEVICE_ID_KEY = "@rewardsplanners_device_id";

type AuthUser = {
  user_id: number;
  name?: string;
  email?: string;
  phone?: string;
  status?: number;
  is_verified?: number;
};

type RegisterPayload = {
  name: string;
  email: string;
  phone?: string;
  password: string;
  cpassword: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  loading: boolean;
  // null = not yet checked; false = must accept; true = already accepted
  termsAccepted: boolean | null;
  setTermsAccepted: (v: boolean) => void;
  // null = no pending popup; number = reward coins to show once, post-login.
  firstLoginReward: number | null;
  markFirstLoginRewardShown: () => void;
  register: (payload: RegisterPayload) => Promise<any>;
  verifyEmail: (token: string) => Promise<boolean>;
  resendVerification: (email: string) => Promise<any>;
  requestLoginOtp: (identifier: string) => Promise<any>;
  verifyLoginOtp: (identifier: string, otp: string) => Promise<any>;
  bootstrapSession: () => Promise<void>;
  restoreSession: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const extractUser = (payload: any): AuthUser | null => normalizeAuthUser(payload);

const generateDeviceId = () => {
  const randomPart = Math.random().toString(36).substring(2, 12);
  const timePart = Date.now().toString(36);

  return `rp-${Platform.OS}-${timePart}-${randomPart}`;
};

const getDeviceName = () => {
  try {
    const brand = String(DeviceInfo.getBrand() || "").trim();
    const model = String(DeviceInfo.getModel() || "").trim();
    const systemName = String(DeviceInfo.getSystemName() || Platform.OS).trim();
    const systemVersion = String(DeviceInfo.getSystemVersion() || "").trim();
    const modelName = brand && model.toLowerCase().startsWith(brand.toLowerCase())
      ? model
      : [brand, model].filter(Boolean).join(" ");
    const operatingSystem = [systemName, systemVersion].filter(Boolean).join(" ");

    return `${modelName || "Unknown device"} (${operatingSystem})`.slice(0, 255);
  } catch {
    if (Platform.OS === "android") return "Android device";
    if (Platform.OS === "ios") return "iOS device";
    return "Unknown device";
  }
};

const getOrCreateDeviceId = async () => {
  const existingDeviceId = await secureGetItem(DEVICE_ID_KEY);

  if (existingDeviceId) {
    return existingDeviceId;
  }

  const newDeviceId = generateDeviceId();
  await secureSetItem(DEVICE_ID_KEY, newDeviceId);
  return newDeviceId;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser]               = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [loading, setLoading]         = useState(false);

  // null  = not yet checked (show Splash while waiting)
  // false = API returned terms_accepted: false  → show TermsGate
  // true  = API returned terms_accepted: true   → show App directly
  const [termsAccepted, setTermsAccepted] = useState<boolean | null>(null);

  // Pending first-login reward popup; set right after login, cleared once
  // the Dashboard has shown it and the user dismissed it.
  const [firstLoginReward, setFirstLoginReward] = useState<number | null>(null);

  const accessTokenRef    = useRef<string | null>(null);
  const isLoggingOutRef   = useRef(false);
  const restoreRetryRef   = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Presence follows the signed-in app session, including screens outside chat.
  useEffect(() => {
    setActiveAuthUserId(user?.user_id ?? null);
    if (user && accessToken) chatSocket.connect(accessToken);
    else chatSocket.disconnect();
  }, [user, accessToken]);

  useEffect(() => () => chatSocket.disconnect(), []);

  const updateAccessToken = useCallback((nextAccessToken: string | null) => {
    accessTokenRef.current = nextAccessToken;
    setAccessToken(nextAccessToken);
  }, []);

  const clearLocalSession = useCallback(async () => {
    // Stop the chat socket from reconnecting with the signed-out user's token.
    chatSocket.disconnect();
    // Drop service booking references so the next account can't reach them.
    clearBookingSession();
    // …and every cached Service query that belongs to this account.
    SERVICE_PRIVATE_QUERY_ROOTS.forEach(queryKey => queryClient.removeQueries({ queryKey }));
    // …and the employee's targeted ads and coupons.
    changeOfferSession(null);
    queryClient.removeQueries({ queryKey: EMPLOYEE_OFFERS_QUERY_ROOT });
    updateAccessToken(null);
    setUser(null);
    setTermsAccepted(null); // reset so next login re-checks
    setFirstLoginReward(null);
    await Promise.all([
      clearAuthToken(),
      secureDeleteItem(REFRESH_TOKEN_KEY),
      resetPushSession(),
    ]);
  }, [updateAccessToken]);

  const fetchProfile = useCallback(async () => {
    const profileRes = await api.get("/v1/auth/user-info");
    const nextUser = extractUser(profileRes.data);
    if (changeOfferSession(nextUser?.user_id ?? null)) {
      queryClient.removeQueries({ queryKey: EMPLOYEE_OFFERS_QUERY_ROOT });
    }
    setUser(nextUser);
    return nextUser;
  }, []);

  // Check terms acceptance once after auth is established.
  // On network error: default true — don't block returning users for a failed fetch.
  const checkTerms = useCallback(async () => {
    try {
      const res = await fetchTermsStatus();
      setTermsAccepted(!!res.terms_accepted);
    } catch {
      setTermsAccepted(true);
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    setLoading(true);
    try {
      const response = await api.post("/v1/auth/register", payload);
      return response.data;
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyEmail = useCallback(async (token: string) => {
    if (!token?.trim()) return false;

    const response = await axios.get(`${API_BASE_URL}/v1/auth/verify-email`, {
      params: { token: token.trim() },
      responseType: "text",
    });

    return response.status >= 200 && response.status < 300;
  }, []);

  const resendVerification = useCallback(async (email: string) => {
    const response = await api.post("/v1/auth/resend-verification", { email });
    return response.data;
  }, []);

  const requestLoginOtp = useCallback(async (identifier: string) => {
    setLoading(true);
    try {
      // Logcat is readable by anything on adb: never log the raw phone/email or the response body.
      const maskedLogin = identifier.length > 4 ? `***${identifier.slice(-4)}` : "***";
      if (__DEV__) {
        console.log("[Auth] Request login OTP:", {
          url: `${API_BASE_URL}/v1/auth/request-otp`,
          login: maskedLogin,
        });
      }
      const response = await api.post("/v1/auth/request-otp", { login: identifier });
      if (__DEV__) {
        console.log("[Auth] Request login OTP success for", maskedLogin);
      }
      return response.data;
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyLoginOtp = useCallback(
    async (identifier: string, otp: string) => {
      setLoading(true);
      try {
        const deviceId   = await getOrCreateDeviceId();
        const deviceName = getDeviceName();
        const response = await api.post("/v1/auth/verify-otp", {
          login: identifier,
          otp,
          device_id:   deviceId,
          device_name: deviceName,
        });

        const nextAccessToken  = response.data?.accessToken  || null;
        const nextRefreshToken = response.data?.refreshToken || null;

        if (!nextAccessToken || !nextRefreshToken) {
          throw new Error("Invalid OTP login response");
        }

        updateAccessToken(nextAccessToken);
        await persistAuthToken(nextAccessToken);

        await secureSetItem(REFRESH_TOKEN_KEY, nextRefreshToken);
        await fetchProfile();

        // Check terms AFTER profile is loaded so the gate screen
        // already has the user's context available.
        await checkTerms();

        // The backend tracks first-login state itself: `awarded` is only
        // true once, ever, per account — subsequent logins return
        // awarded: false, so no local "already shown" bookkeeping needed.
        const reward = response.data?.firstLoginReward;
        if (reward?.awarded === true && reward?.coins > 0) {
          setFirstLoginReward(reward.coins);
        }

        return response.data;
      } finally {
        setLoading(false);
      }
    },
    [fetchProfile, checkTerms, updateAccessToken],
  );

  const markFirstLoginRewardShown = useCallback(() => {
    setFirstLoginReward(null);
  }, []);

  const restoreSession = useCallback(async () => {
    const currentAccessToken = accessTokenRef.current;

    // If the in-memory token is still valid and not expiring soon, skip the
    // refresh call entirely and just re-validate profile/terms.
    if (currentAccessToken && !isTokenExpiringSoon(currentAccessToken)) {
      await fetchProfile();
      await checkTerms();
      return;
    }

    const refreshToken = await secureGetItem(REFRESH_TOKEN_KEY);

    if (!refreshToken) {
      updateAccessToken(null);
      setUser(null);
      return;
    }

    try {
      const refreshRes = await axios.post(`${API_BASE_URL}/v1/auth/refresh`, {
        refreshToken,
      });

      const nextAccessToken = refreshRes.data?.accessToken || null;
      const nextRefreshToken = refreshRes.data?.refreshToken || null;

      if (!nextAccessToken || !nextRefreshToken) {
        throw new Error("Missing token pair from refresh");
      }

      // The backend rotates refresh tokens, so save both replacements before
      // making any authenticated follow-up request.
      await Promise.all([
        persistAuthToken(nextAccessToken),
        secureSetItem(REFRESH_TOKEN_KEY, nextRefreshToken),
      ]);
      updateAccessToken(nextAccessToken);

      await fetchProfile();

      // Re-check terms on every session restore so the gate shows
      // correctly if the user was previously mid-onboarding.
      await checkTerms();
    } catch (error: any) {
      const status = error?.response?.status;

      // Only clear the local session on a definitive auth failure
      // (401/403). Network blips and timeouts should not log the user out.
      if (status === 401 || status === 403) {
        await clearLocalSession();
      }
      throw error;
    }
  }, [clearLocalSession, fetchProfile, checkTerms, updateAccessToken]);

  const bootstrapSession = useCallback(async () => {
    const maxRestoreAttempts = 3;
    let restoreAttempts = 0;

    const attemptRestore = async () => {
      restoreAttempts += 1;

      try {
        await restoreSession();
        setIsInitializing(false);
      } catch (error: any) {
        const status = Number(error?.response?.status || 0);

        // Maintenance blocks user-info even after token refresh succeeds.
        // Keep restoring the saved session until that endpoint is available;
        // otherwise exhausting the normal retry limit reveals the login screen.
        if (status === 503 && error?.response?.data?.maintenance === true) {
          restoreAttempts -= 1;
          setIsInitializing(true);
          restoreRetryRef.current = setTimeout(attemptRestore, 5000);
          return;
        }

        if (status === 401 || status === 403) {
          // The stored refresh session is definitively invalid/revoked.
          setIsInitializing(false);
          return;
        }

        // A local/offline backend must not hold the app on Splash forever.
        // Preserve the stored session and retry briefly in the background.
        setIsInitializing(false);

        if (restoreAttempts < maxRestoreAttempts) {
          restoreRetryRef.current = setTimeout(attemptRestore, 5000);
        }
      }
    };

    await attemptRestore();
  }, [restoreSession]);

  useEffect(() => {
    setSessionHandlers({
      getAccessToken: () => accessTokenRef.current,

      getRefreshToken: async () => secureGetItem(REFRESH_TOKEN_KEY),

      onSessionRefresh: async (nextAccessToken, nextRefreshToken) => {
        await Promise.all([
          persistAuthToken(nextAccessToken),
          secureSetItem(REFRESH_TOKEN_KEY, nextRefreshToken),
        ]);
        updateAccessToken(nextAccessToken);
      },

      onLogout: async () => {
        await clearLocalSession();
      },
    });

    return () => {
      setSessionHandlers(null);
    };
  }, [clearLocalSession, updateAccessToken]);

  useEffect(() => {
    bootstrapSession();

    return () => {
      if (restoreRetryRef.current) {
        clearTimeout(restoreRetryRef.current);
      }
    };
  }, [bootstrapSession]);

  const logout = useCallback(async () => {
    if (isLoggingOutRef.current) return;

    isLoggingOutRef.current = true;
    setLoading(true);

    try {
      const [refreshToken, fcmToken] = await Promise.all([
        secureGetItem(REFRESH_TOKEN_KEY),
        getPushTokenForLogout(),
      ]);

      // With fcm_token the backend unlinks only this device; without it, it
      // would sign every one of the user's devices out of push.
      await api.post("/v1/auth/logout", {
        refreshToken: refreshToken || undefined,
        fcm_token: fcmToken || undefined,
      });
    } catch {
      // logout local session even if API fails
    } finally {
      await clearLocalSession();
      isLoggingOutRef.current = false;
      setLoading(false);
    }
  }, [clearLocalSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      isAuthenticated: Boolean(user && accessToken),
      isInitializing,
      loading,
      termsAccepted,
      setTermsAccepted,
      firstLoginReward,
      markFirstLoginRewardShown,
      register,
      verifyEmail,
      resendVerification,
      requestLoginOtp,
      verifyLoginOtp,
      bootstrapSession,
      restoreSession,
      logout,
    }),
    [
      user,
      accessToken,
      isInitializing,
      loading,
      termsAccepted,
      firstLoginReward,
      markFirstLoginRewardShown,
      register,
      verifyEmail,
      resendVerification,
      requestLoginOtp,
      verifyLoginOtp,
      bootstrapSession,
      restoreSession,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
};
