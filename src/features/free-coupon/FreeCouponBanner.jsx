"use client";

import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import clsx from "clsx";
import { Button } from "@/components/site/ui/Button";
import { useAuth } from "@/features/auth/context/AuthContext.jsx";
import { couponMessage } from "@/features/subscription/accessText.js";
import { clearCouponResult } from "./freeCoupon.js";
import { useFreeCoupon } from "./useFreeCoupon.js";

/** The slim bar above the navbar: the offer being held, then what came of it. Nothing while there is neither. */
export function FreeCouponBanner() {
  const pathname = usePathname();
  const { isAuthenticated, isLoading, subscription } = useAuth();
  const { offer, redeeming, failed, redeemed, error, activate } = useFreeCoupon();

  // The Google callback page is finishing a sign-in, so "sign up" would be wrong there.
  if (isLoading || pathname === "/cognito-callback") return null;

  if (error) return <Bar tone="error" message={error} onDismiss={clearCouponResult} />;

  if (redeemed) {
    // The loaded subscription is newer: a download can start the days this message said were waiting.
    const message = couponMessage(subscription?.freeCoupon ? subscription : redeemed);
    return <Bar tone="success" message={message ?? "Your coupon is saved to your account."} onDismiss={clearCouponResult} />;
  }

  if (!offer || redeeming) return null;
  if (offer.requiresPaymentMethod) {
    return (
      <Bar
        message={`You have 1 offer: ${offer.offerName}. Choose a plan and add a payment method to start it.`}
        action={
          <Button variant="white" size="tool" className="h-9 py-0!" href="/#pricing">
            Choose a plan
          </Button>
        }
      />
    );
  }
  return (
    <Bar
      message={failed ? `We couldn't activate your ${offer.offerName} just now.` : `You have 1 offer: ${offer.offerName}, no card needed.`}
      action={
        <Button
          variant="white"
          size="tool"
          className="h-9 py-0!"
          onClick={() => activate(offer, `${window.location.pathname}${window.location.search}`)}
        >
          {failed ? "Try again" : isAuthenticated ? "Activate" : "Sign up to activate"}
        </Button>
      }
    />
  );
}

function Bar({ tone, message, action, onDismiss }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={clsx(
        "flex min-h-[52px] items-center justify-center gap-x-4 gap-y-2 px-4 py-2 text-[14px] leading-[1.3] font-semibold sm:text-[15px]",
        tone === "error" ? "bg-[#fef0f0] text-[#b91c1c]" : tone === "success" ? "bg-[#e7f8f2] text-[#087a57]" : "bg-brand text-white",
      )}
    >
      <p className="min-w-0 text-balance">{message}</p>
      {action}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:bg-black/5"
        >
          <X size={16} aria-hidden />
        </button>
      )}
    </div>
  );
}
