"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  clearTokens,
  decodeJwtPayload,
  getAccessToken,
  getIdToken,
  getUserEmail,
  setUserEmail,
} from "../services/tokenStore.js";
import { createUserInCloud } from "../services/userService.js";
import { EVENTS, trackEvent } from "@/lib/analytics";
import { getSubscription } from "@/features/subscription/services/subscriptionService.js";
import { clearCouponResult, lookUpHeldCoupon, redeemHeldCoupon, settleHeldCoupon } from "@/features/free-coupon/freeCoupon.js";

const AuthContext = createContext(null);

// Cognito's browser SDK is sizeable. Keep it out of the persistent site
// layout and download it only when the visitor performs an auth action.
const runAuthOperation = async (operation, ...args) => {
  const authService = await import("../services/authService.js");
  return authService[operation](...args);
};

const signUp = (...args) => runAuthOperation("signUp", ...args);
const confirmSignUp = (...args) => runAuthOperation("confirmSignUp", ...args);
const resendConfirmationCode = (...args) =>
  runAuthOperation("resendConfirmationCode", ...args);
const forgotPassword = (...args) => runAuthOperation("forgotPassword", ...args);
const confirmResetPassword = (...args) =>
  runAuthOperation("confirmResetPassword", ...args);

function deriveUserFromIdToken() {
  const idToken = getIdToken();
  if (!idToken) return null;
  const payload = decodeJwtPayload(idToken);
  if (!payload) return null;
  return {
    id: payload.sub,
    email: payload.email || getUserEmail(),
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [subscription, setSubscription] = useState(null);

  // Reads can overlap during sign-in; only the latest one may set the state, or a status from before the coupon was redeemed comes back.
  const latestLoad = useRef(0);
  const loadSubscription = useCallback(async () => {
    const load = ++latestLoad.current;
    const response = await getSubscription();
    const status = response.success ? (response.data ?? null) : null;
    if (load === latestLoad.current) {
      setSubscription(status);
      settleHeldCoupon(status);
    }
    return status;
  }, []);

  const hydrate = useCallback(async ({ redeem = false } = {}) => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setIsAuthenticated(false);
      setSubscription(null);
      setIsLoading(false);
      lookUpHeldCoupon();
      return;
    }
    const derived = deriveUserFromIdToken();
    setUser(derived);
    setIsAuthenticated(true);
    try {
      if (redeem) await redeemHeldCoupon();
      await loadSubscription();
    } finally {
      setIsLoading(false);
    }
  }, [loadSubscription]);

  useEffect(() => {
    hydrate({ redeem: true });
  }, [hydrate]);

  useEffect(() => {
    // No redeeming here: Google tokens are stored before the account exists, and loginWithGoogle redeems once it does.
    const handleStateChanged = () => {
      hydrate();
    };
    window.addEventListener("auth:stateChanged", handleStateChanged);
    return () => window.removeEventListener("auth:stateChanged", handleStateChanged);
  }, [hydrate]);

  useEffect(() => {
    const handler = () => {
      setUser(null);
      setIsAuthenticated(false);
      setSubscription(null);
      clearCouponResult();
    };
    window.addEventListener("auth:loggedOut", handler);
    return () => window.removeEventListener("auth:loggedOut", handler);
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const result = await runAuthOperation("signIn", email, password);
      if (!result.success) {
        throw new Error(result.error || "Sign in failed");
      }
      setUserEmail(email);
      const derived = deriveUserFromIdToken();
      setUser(derived);
      setIsAuthenticated(true);
      trackEvent(EVENTS.loggedIn, { method: "email" });
      await redeemHeldCoupon();
      await loadSubscription();
      return derived;
    },
    [loadSubscription],
  );

  const loginWithGoogle = useCallback(
    async (tokens, idTokenClaims) => {
      const { email, name: fullName, sub, phoneNumber } = idTokenClaims;

      setUserEmail(email);
      const derived = deriveUserFromIdToken();
      setUser(derived);
      setIsAuthenticated(true);
      trackEvent(EVENTS.loggedIn, { method: "google" });

      if (phoneNumber) {
        try {
          const userResp = await createUserInCloud({
            id: sub,
            email,
            fullName: fullName || email.split("@")[0],
            phoneNumber,
          });
          if (!userResp.success) {
            setUser(null);
            setIsAuthenticated(false);
            throw new Error(userResp.error || "Failed to create user record");
          }
        } catch (err) {
          setUser(null);
          setIsAuthenticated(false);
          throw err;
        }
      }

      await redeemHeldCoupon();
      await loadSubscription();
      return derived;
    },
    [loadSubscription],
  );

  const completeSignup = useCallback(
    async ({ id, email, fullName, phoneNumber, password }) => {
      const signinResult = await runAuthOperation("signIn", email, password);
      if (!signinResult.success) {
        throw new Error(signinResult.error || "Failed to sign in after signup");
      }
      const userResp = await createUserInCloud({
        id,
        email,
        fullName,
        phoneNumber,
      });
      if (!userResp.success) {
        throw new Error(userResp.error || "Failed to create user record");
      }
      setUserEmail(email);
      const derived = deriveUserFromIdToken();
      setUser(derived);
      setIsAuthenticated(true);
      await redeemHeldCoupon();
      await loadSubscription();
      return derived;
    },
    [loadSubscription],
  );

  const logout = useCallback(async () => {
    clearTokens();
    setUser(null);
    setIsAuthenticated(false);
    setSubscription(null);
    clearCouponResult();
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      isLoading,
      subscription,
      hasActiveSubscription: !!subscription?.hasActiveSubscription,
      login,
      loginWithGoogle,
      logout,
      completeSignup,
      refreshSubscription: loadSubscription,
      signUp,
      confirmSignUp,
      resendConfirmationCode,
      forgotPassword,
      confirmResetPassword,
    }),
    [
      user,
      isAuthenticated,
      isLoading,
      subscription,
      login,
      loginWithGoogle,
      logout,
      completeSignup,
      loadSubscription,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
