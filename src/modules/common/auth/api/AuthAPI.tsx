  import axios from "axios";
  import AsyncStorage from "@react-native-async-storage/async-storage";
  import api from "./axios";
  import { secureDeleteItem, secureGetItem, secureSetItem } from "../services/secureStorage";
  const AUTH_TOKEN_KEY = "@rewardsplanners_auth_token";
  const AUTH_USER_NAME_KEY = "@rewardsplanners_user_name";

  let authToken: string | null = null;

  const normalizeToken = (token?: string | null) => {
    const cleaned = String(token || "").trim();

    if (!cleaned || cleaned === "logged-in-session") {
      return null;
    }

    if (cleaned.toLowerCase().startsWith("bearer ")) {
      return cleaned.slice(7).trim() || null;
    }

    return cleaned;
  };

  const applyAuthHeader = (token?: string | null) => {
    if (token) {
      axios.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common.Authorization;
    }
  };

  const extractToken = (responseData: any) => {
    return (
      responseData?.token ||
      responseData?.accessToken ||
      responseData?.access_token ||
      responseData?.data?.token ||
      responseData?.data?.accessToken ||
      responseData?.data?.access_token ||
      responseData?.data?.jwt ||
      responseData?.jwt ||
      responseData?.data?.tokens?.access?.token ||
      responseData?.tokens?.access?.token ||
      null
    );
  };

  const extractUserName = (responseData: any) => {
    return (
      responseData?.name ||
      responseData?.user?.name ||
      responseData?.user?.full_name ||
      responseData?.user?.username ||
      responseData?.data?.name ||
      responseData?.data?.user?.name ||
      responseData?.data?.user?.full_name ||
      responseData?.data?.user?.username ||
      null
    );
  };

  export const setAuthToken = (token?: string | null) => {
    authToken = normalizeToken(token);
    applyAuthHeader(authToken);
  };

  export const persistAuthToken = async (token?: string | null) => {
    const normalizedToken = normalizeToken(token);
    setAuthToken(normalizedToken);

    if (normalizedToken) {
      await secureSetItem(AUTH_TOKEN_KEY, normalizedToken);
      return;
    }

    await secureDeleteItem(AUTH_TOKEN_KEY);
  };

  export const hydrateAuthToken = async () => {
    const storedToken = await secureGetItem(AUTH_TOKEN_KEY);
    const normalizedToken = normalizeToken(storedToken);

    if (!normalizedToken && storedToken) {
      await secureDeleteItem(AUTH_TOKEN_KEY);
    }

    setAuthToken(normalizedToken);
    return normalizedToken;
  };

  export const clearAuthToken = async () => {
    await persistAuthToken(null);
  };

  export const setStoredUserName = async (name?: string | null) => {
    const normalizedName = String(name || "").trim();

    if (!normalizedName) {
      await AsyncStorage.removeItem(AUTH_USER_NAME_KEY);
      return;
    }

    await AsyncStorage.setItem(AUTH_USER_NAME_KEY, normalizedName);
  };

  export const getStoredUserName = async () => {
    const storedName = await AsyncStorage.getItem(AUTH_USER_NAME_KEY);
    const normalizedName = String(storedName || "").trim();
    return normalizedName || null;
  };

  export const getAuthToken = () => authToken;
  export const isAuthenticated = () => Boolean(authToken);

  export const getAuthHeaders = async () => {
    const token =
      getAuthToken() || normalizeToken(await secureGetItem(AUTH_TOKEN_KEY));

    if (!token) {
      applyAuthHeader(null);
      return {};
    }

    setAuthToken(token);

    return {
      Authorization: `Bearer ${token}`,
    };
  };

  export const fetchUserInfo = async () => {
    // Fast-path: check in-memory token synchronously before any async work.
    if (!isAuthenticated()) {
      return null;
    }

    try {
      const headers = await getAuthHeaders();

      if (!headers.Authorization) {
        // Token was present in memory but cleared by getAuthHeaders (invalid/expired)
        return null;
      }

      const res = await api.get("/v1/auth/user-info", { headers });

      const responseData = res?.data || {};
      const user =
        responseData?.user ||
        responseData?.data?.user ||
        responseData?.data ||
        null;

      const fullName = user?.name || user?.full_name || user?.username || null;
      const nameParts = fullName ? fullName.trim().split(/\s+/) : [];
      const firstName = nameParts[0] || null;
      const lastName = nameParts.slice(1).join(" ") || null;

      const defaultAddress = user?.defaultAddress || null;
      const city = defaultAddress?.city || null;
      const pincode = defaultAddress?.zipcode || null;
      const state = defaultAddress?.state || null;

      const result = {
        ...responseData,
        user: {
          ...user,
          first_name: firstName,
          last_name: lastName,
          city,
          pincode,
          state,
        },
        name: fullName,
      };

      return result;
    } catch (error: any) {
      const status = error?.response?.status;
      
      if (status === 401) {
        console.debug('User info fetch: Unauthorized (token may be expired)');
        await clearAuthToken();
        return null;
      }
      
      if (status >= 500) {
        console.warn('User info fetch: Server error', status);
        return null;
      }
      
      console.debug('User info fetch failed:', error?.message || error);
      return null;
    }
  };

  export type DeleteCustomerResponse = {
    success: boolean;
    status?: string;
    message: string;
    data?: {
      gracePeriodDays: number;
      deletionRequestedAt: string;
      permanentDeletionAt: string;
    };
  };

  export const deleteCustomer = async (): Promise<DeleteCustomerResponse> => {
    try {
      const res = await api.delete("/v1/auth/delete-customer");

      return res.data;
    } catch (error) {
      console.error('Delete customer API failed', error);
      throw error;
    }
  };

  export const updateProfile = async (formData: FormData) => {
    const res = await api.put("/v1/auth/profile", formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  };
