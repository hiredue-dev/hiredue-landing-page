"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useAuth } from "@/features/auth/context/AuthContext.jsx";
import { useAuthModal } from "@/features/auth/components/FloatingAuthModal.jsx";
import { getServerState, getState, holdOffer, redeemHeldCoupon, subscribe } from "./freeCoupon.js";

/** What freeCoupon.js knows, plus `activate(offer, redirectTo)`: puts the offer on the account, asking a signed-out visitor to sign up first. */
export function useFreeCoupon() {
  const state = useSyncExternalStore(subscribe, getState, getServerState);
  const { isAuthenticated, refreshSubscription } = useAuth();
  const { showModal } = useAuthModal();

  const activate = useCallback(
    async (offer, redirectTo) => {
      holdOffer(offer);
      if (!isAuthenticated) {
        // Signing in redeems the held code by itself (AuthContext).
        showModal({ view: "signup", redirectTo });
        return;
      }
      await redeemHeldCoupon();
      // The coupon's own answer is already on the page; this only brings the rest of the site up to date.
      await refreshSubscription().catch(() => {});
    },
    [isAuthenticated, refreshSubscription, showModal],
  );

  return { ...state, activate };
}
