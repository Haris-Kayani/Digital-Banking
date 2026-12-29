import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEYS = {
  accessToken: "ubank.accessToken",
  refreshToken: "ubank.refreshToken",
  lastMobile: "ubank.lastMobile",
} as const;

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      if (typeof window !== "undefined") window.localStorage.setItem(key, value);
    } catch {
      // ignore storage quota errors on web
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function removeItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      if (typeof window !== "undefined") window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const tokenStorage = {
  getAccessToken: () => getItem(KEYS.accessToken),
  getRefreshToken: () => getItem(KEYS.refreshToken),
  getLastMobile: () => getItem(KEYS.lastMobile),
  setLastMobile: (mobile: string) => setItem(KEYS.lastMobile, mobile),
  async setTokens(accessToken: string, refreshToken: string) {
    await Promise.all([
      setItem(KEYS.accessToken, accessToken),
      setItem(KEYS.refreshToken, refreshToken),
    ]);
  },
  async clearTokens() {
    await Promise.all([removeItem(KEYS.accessToken), removeItem(KEYS.refreshToken)]);
  },
};
