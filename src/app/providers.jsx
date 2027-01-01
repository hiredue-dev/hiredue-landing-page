"use client";

import { MotionConfig } from "framer-motion";
import WaitlistProvider from "./providers/WaitlistProvider.jsx";
import { AuthProvider } from "@/features/auth/context/AuthContext.jsx";
import { AuthModalProvider } from "@/features/auth/components/FloatingAuthModal.jsx";
import AttributionCapture from "@/features/attribution/AttributionCapture.jsx";
import FreeCouponCapture from "@/features/free-coupon/FreeCouponCapture.jsx";

export default function Providers({ children }) {
  /* reducedMotion="user": every framer-motion animation on the site honours
     the OS "reduce motion" setting (transforms drop, opacity still fades) */
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AttributionCapture />
        {/* Inside AuthProvider on purpose: a child's effect runs first, so the code is held before the provider looks for one. */}
        <FreeCouponCapture />
        <AuthModalProvider>
          <WaitlistProvider>{children}</WaitlistProvider>
        </AuthModalProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
