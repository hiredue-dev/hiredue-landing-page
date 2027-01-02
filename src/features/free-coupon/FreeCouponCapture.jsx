"use client";

import { useEffect } from "react";
import { captureCoupon } from "./freeCoupon.js";

/** Holds the code of a campaign link on whatever page a visitor lands on. Renders nothing. */
export default function FreeCouponCapture() {
  useEffect(() => {
    captureCoupon(window.location.search);
    const url = new URL(window.location.href);
    if (!url.searchParams.has("coupon")) return undefined;
    // Out of the address once held, or every refresh would bring back a code that was already used or refused.
    url.searchParams.delete("coupon");
    // After this render, because Next only follows replaceState once its router has mounted.
    const timer = setTimeout(() => window.history.replaceState(null, "", url));
    return () => clearTimeout(timer);
  }, []);
  return null;
}
