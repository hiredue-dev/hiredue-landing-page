"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { Button } from "@/components/site/ui/Button";
import { Eyebrow, Reveal } from "@/components/site/ui/Primitives";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useAuthModal } from "@/features/auth/components/FloatingAuthModal.jsx";
import { assets } from "@/lib/assets";
import { pricing } from "@/lib/content";
import { spring } from "@/lib/motion";
import useCheckoutPolling from "@/features/subscription/hooks/useCheckoutPolling";
import {
  createCheckout,
  getProducts,
  sortPlans,
  validateCoupon,
} from "@/features/subscription/services/subscriptionService";
import { autopayTerms, daysFree } from "@/features/subscription/accessText.js";
import { formatPrice } from "@/features/subscription/price.js";
import { dropOffer, findFreeCoupon, holdOffer, setDiscountCode } from "@/features/free-coupon/freeCoupon.js";
import { useFreeCoupon } from "@/features/free-coupon/useFreeCoupon.js";
import { Busy } from "@/components/site/ui/Spinner";

const BILLING_INTERVALS = {
  day: { plan: "Daily plan", billed: "Billed daily" },
  week: { plan: "Weekly plan", billed: "Billed weekly" },
  month: { plan: "Monthly plan", billed: "Billed monthly" },
  year: { plan: "Annual plan", billed: "Billed annually" },
};

/* ---- Coupons ------------------------------------------------------------
   One box takes two kinds of code. A free coupon gives days without paying, so
   it works for anyone and never goes to checkout, unless it requires a payment
   method: then it is used by buying a plan, as a discount code is. A discount code applies to
   Razorpay plans (ids `plan_…`); other plans take theirs on the payment page. */

const takesCoupon = (productId) => String(productId).startsWith("plan_");

/** Whether the coupon may be used on this plan. No plan list means every plan. */
function couponCovers(coupon, productId) {
  if (!coupon || !takesCoupon(productId)) return false;
  return !coupon.planIds?.length || coupon.planIds.includes(productId);
}

/**
 * What a plan costs with the coupon, in minor units, or null when the coupon
 * carries no discount details to preview. Never below zero.
 */
function couponPrice(baseMinor, coupon) {
  if (!coupon?.discountType || !coupon.discountValue) return null;
  const discounted =
    coupon.discountType === "percent"
      ? Math.round(baseMinor * (1 - coupon.discountValue / 100))
      : baseMinor - coupon.discountValue;
  return Math.max(0, discounted);
}

/** "your first payment" / "your first 3 payments" / null when it never ends. */
function couponSpan(coupon) {
  if (coupon.discountCycles == null) return null;
  return coupon.discountCycles === 1
    ? "your first payment"
    : `your first ${coupon.discountCycles} payments`;
}

/** One line saying what the applied coupon gives. */
function couponSummary(coupon) {
  if (!coupon.discountType || !coupon.discountValue) {
    return coupon.description || "Your discount is applied at payment.";
  }
  const amount =
    coupon.discountType === "percent"
      ? `${coupon.discountValue}% off`
      : `${formatPrice(coupon.discountValue, "INR")} off`;
  const span = couponSpan(coupon);
  return span ? `${amount} ${span}` : `${amount} every payment`;
}

/** The coupon as the backend accepts it for this account. Throws with the customer's words when it does not. */
async function checkCoupon(planId, code) {
  const response = await validateCoupon(planId, code);
  if (!response.success || !response.data?.valid) {
    throw new Error(
      (typeof response.error === "string" && response.error) ||
        "This coupon code could not be applied.",
    );
  }
  return response.data;
}

const METHOD_LABELS = { upi: "UPI", card: "a card" };

function getBillingPeriod(price) {
  const parsedCount = Number(price?.payment_frequency_count);
  const count =
    Number.isFinite(parsedCount) && parsedCount > 0 ? parsedCount : 1;
  const interval = price?.payment_frequency_interval?.toLowerCase() || "month";
  return { count, interval };
}

function pluralizeInterval(interval, count) {
  if (count === 1) return interval;
  return interval.endsWith("s") ? interval : `${interval}s`;
}

function billingLabel(price) {
  if (!price) return "";
  const { count, interval } = getBillingPeriod(price);
  return count === 1
    ? `/ ${interval}`
    : `/ ${count} ${pluralizeInterval(interval, count)}`;
}

function planTagline(price) {
  const { count, interval } = getBillingPeriod(price);
  if (count === 1)
    return BILLING_INTERVALS[interval]?.billed ?? `Billed every ${interval}`;
  return `Billed every ${count} ${pluralizeInterval(interval, count)}`;
}

function planName(price) {
  const { count, interval } = getBillingPeriod(price);
  if (count === 1) {
    return (
      BILLING_INTERVALS[interval]?.plan ??
      `${interval[0].toUpperCase()}${interval.slice(1)} plan`
    );
  }
  return `${count}-${interval} plan`;
}

/**
 * `initialPlans` is the signed-out price list, fetched on the server so the
 * plans are in the HTML. The browser still reloads the list, since a
 * signed-in visitor's can differ.
 */
export function Pricing({ initialPlans = [] }) {
  const router = useRouter();
  const { isAuthenticated, refreshSubscription } = useAuth();
  const { showModal } = useAuthModal();

  const [products, setProducts] = useState(initialPlans);
  const [status, setStatus] = useState(initialPlans.length ? "ready" : "loading");

  const [checkoutLoadingId, setCheckoutLoadingId] = useState(null);
  const [checkoutError, setCheckoutError] = useState(null);

  const [couponCode, setCouponCode] = useState("");
  // The coupon the backend accepted, with what it knows of the discount.
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState(null);
  const [applying, setApplying] = useState(false);
  // A free coupon typed here; one from a campaign link is held by useFreeCoupon.
  const [typedOffer, setTypedOffer] = useState(null);
  // "Use another code" on the offer from the link, which stays held.
  const [offerHidden, setOfferHidden] = useState(false);
  const { offer: heldOffer, redeeming, discountCode, activate } = useFreeCoupon();
  const freeOffer = typedOffer ?? (offerHidden ? null : heldOffer);
  // The code that goes to checkout with the plans it covers.
  const planCoupon = appliedCoupon ?? (freeOffer?.requiresPaymentMethod ? freeOffer : null);

  const {
    polling,
    verifying,
    error: pollError,
    setError: setPollError,
    start,
    verifyNow,
  } = useCheckoutPolling({
    onActive: () => {
      setCheckoutLoadingId(null);
      refreshSubscription().catch(() => {});
      router.replace("/download");
    },
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await getProducts();
        if (!response.success) throw new Error(response.error || "Failed to load plans");
        const sorted = sortPlans(response.data);
        if (cancelled) return;
        if (sorted.length) {
          setProducts(sorted);
          setStatus("ready");
        } else if (!initialPlans.length) {
          setStatus("error");
        }
      } catch {
        // keep the server's plans on screen if there are any
        if (!cancelled && !initialPlans.length) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
    // Reloaded on sign-in and sign-out: the price list can differ for a
    // signed-in visitor.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initialPlans is the first render's
  }, [isAuthenticated]);

  // A coupon belongs to the price list it was checked against.
  useEffect(() => {
    setAppliedCoupon(null);
    setCouponError(null);
  }, [isAuthenticated]);

  // A link's code that turned out to be a discount code, or one typed before leaving for Google sign-in.
  useEffect(() => {
    if (discountCode) setCouponCode((typed) => typed || discountCode);
  }, [discountCode]);

  const couponPlanId = products.find((p) => takesCoupon(p.productId))?.productId ?? null;

  // Shown as applied from here on, and held, so it survives the sign-up and the payment page.
  const applyAutopayOffer = useCallback((offer) => {
    holdOffer(offer);
    setTypedOffer(null);
    setOfferHidden(false);
    setCouponCode("");
  }, []);

  const applyCoupon = async (event) => {
    event?.preventDefault();
    const code = couponCode.trim();
    if (!code || applying) return;

    setApplying(true);
    setCouponError(null);
    try {
      const found = await findFreeCoupon(code);
      if (found.kind === "free" && found.offer.requiresPaymentMethod) {
        // Signed in, the backend can also say whether this account may use it.
        if (isAuthenticated && couponPlanId) await checkCoupon(couponPlanId, code);
        applyAutopayOffer(found.offer);
        return;
      }
      if (found.kind === "free") {
        setTypedOffer(found.offer);
        setCouponCode("");
        return;
      }
      if (found.kind === "refused") throw new Error(found.reason);
      if (found.kind === "unknown") throw new Error("We couldn't check this code just now. Please try again.");

      // Checking a discount code needs an account, as buying does.
      if (!isAuthenticated) {
        setDiscountCode(code);
        showModal({ view: "signup", redirectTo: "/#pricing" });
        return;
      }
      if (!couponPlanId) throw new Error("This isn't a free coupon. If it's a discount code, enter it on the payment page.");
      const discount = await checkCoupon(couponPlanId, code);
      setAppliedCoupon(discount);
      setCouponCode(discount.code);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    } finally {
      setApplying(false);
    }
  };

  const removeCoupon = () => {
    if (!appliedCoupon) dropOffer();
    setAppliedCoupon(null);
    setCouponCode("");
    setDiscountCode(null);
    setCouponError(null);
  };

  const handleSelect = useCallback(
    async (product) => {
      setCheckoutError(null);

      if (!isAuthenticated) {
        showModal({ view: "signup", redirectTo: "/#pricing" });
        return;
      }

      setCheckoutLoadingId(product.productId);

      // An applied code goes with the plans it covers; a plan it doesn't cover
      // is bought at the full price its card shows. A typed but unapplied code
      // is still sent: the backend refuses a bad one before any payment page
      // opens. A free coupon is not, because the checkout would refuse it.
      let coupon = planCoupon
        ? couponCovers(planCoupon, product.productId)
          ? planCoupon.code
          : ""
        : takesCoupon(product.productId)
          ? couponCode.trim()
          : "";

      try {
        if (coupon && !planCoupon) {
          const found = await findFreeCoupon(coupon);
          // Going on without it could charge the full price to someone who typed a good discount code.
          if (found.kind === "unknown") {
            throw new Error("We couldn't check your coupon code just now. Try again, or clear it to pay the full price.");
          }
          if (found.kind === "free" && found.offer.requiresPaymentMethod) {
            // The plans now show what this code means for them; the person decides on that, with another click.
            applyAutopayOffer(found.offer);
            setCheckoutLoadingId(null);
            return;
          }
          if (found.kind !== "not_free") {
            coupon = "";
            setCouponCode("");
          }
          if (found.kind === "free") setTypedOffer(found.offer);
          if (found.kind === "refused") setCouponError(found.reason);
        }
        const response = await createCheckout(product.productId, coupon);
        if (!response.success || !response.data?.checkoutUrl) {
          if (response.status === 400 && coupon && planCoupon?.requiresPaymentMethod) {
            // A checkout is refused for the plan or the account too. Only a coupon refused on its own is done with.
            const check = await validateCoupon(product.productId, coupon);
            if (check.status === 400) dropOffer();
          }
          throw new Error(response.error || "Failed to create checkout session");
        }
        window.open(response.data.checkoutUrl, "_blank", "noopener,noreferrer");
        start();
      } catch (err) {
        setCheckoutError(err.message || "Something went wrong. Please try again.");
        setCheckoutLoadingId(null);
      }
    },
    [isAuthenticated, showModal, start, planCoupon, couponCode, applyAutopayOffer],
  );

  const featuredId =
    products.find((p) => String(p.metadata?.Is_best).toLowerCase() === "true")?.productId ??
    products[Math.floor(products.length / 2)]?.productId;

  return (
    <section id="pricing" className="relative pb-[120px] md:pb-[200px]">
      <div className="container-wide">
        <div className="flex flex-col items-center gap-[50px]">
          <Reveal className="flex flex-col items-center gap-2.5">
            <Eyebrow>{pricing.eyebrow}</Eyebrow>
            <h2 className="t-h2 text-center">{pricing.title}</h2>
          </Reveal>

          <div className="flex w-full flex-col items-center gap-[30px]">
            {/* Outside the plans on purpose: a free coupon needs no plan, so it works even when they fail to load. */}
            <CouponBox
              code={couponCode}
              onCodeChange={(value) => {
                setCouponCode(value);
                setCouponError(null);
                if (discountCode) setDiscountCode(null);
              }}
              applied={planCoupon}
              offer={freeOffer}
              signedIn={isAuthenticated}
              activating={redeeming}
              onActivate={() => {
                activate(freeOffer, "/#pricing");
                // Held from here on, so the held offer takes over from the typed one.
                setTypedOffer(null);
                setOfferHidden(false);
              }}
              onRemoveOffer={() => {
                setTypedOffer(null);
                setOfferHidden(true);
              }}
              error={couponError}
              applying={applying}
              disabled={polling || checkoutLoadingId !== null}
              onApply={applyCoupon}
              onRemove={removeCoupon}
            />

            {status === "loading" && (
              <p className="t-body-lg text-dim py-[60px]">{pricing.loading}</p>
            )}
            {status === "error" && (
              <p className="t-body-lg text-dim py-[60px]">{pricing.error}</p>
            )}

            {status === "ready" && (
              <Reveal y={30} className="flex w-full flex-col gap-[30px]">
                {checkoutError && (
                  <StatusBanner
                    variant="error"
                    message={checkoutError}
                    onDismiss={() => setCheckoutError(null)}
                  />
                )}
                {polling && (
                  <StatusBanner
                    variant="info"
                    message="Checkout opened in a new tab. Waiting for payment confirmation…"
                    onVerify={verifyNow}
                    verifying={verifying}
                    verifyLabel="I've completed payment"
                  />
                )}
                {pollError && (
                  <StatusBanner
                    variant="error"
                    message={pollError}
                    onVerify={verifyNow}
                    verifying={verifying}
                    onDismiss={() => setPollError(null)}
                  />
                )}

                <div className="grid w-full gap-5 md:grid-cols-3">
                  {products.map((product) => (
                    <PlanCard
                      key={product.productId}
                      product={product}
                      coupon={planCoupon}
                      featured={product.productId === featuredId}
                      onSelect={handleSelect}
                      loading={checkoutLoadingId === product.productId}
                      disabled={
                        polling ||
                        (checkoutLoadingId !== null && checkoutLoadingId !== product.productId)
                      }
                    />
                  ))}
                </div>
                <ul className="flex flex-wrap items-center justify-center gap-3">
                  {(planCoupon?.requiresPaymentMethod ? pricing.notesWithPaymentMethod : pricing.notes).map((note) => (
                    <li
                      key={note}
                      className="flex items-center gap-1.5 rounded-full bg-[rgba(16,185,129,0.12)] px-4 py-2"
                    >
                      <Image
                        src={assets.icons.checkGreen}
                        alt=""
                        width={16}
                        height={16}
                        className="size-4 shrink-0"
                      />
                      <span className="text-[15px] leading-[1.3] font-semibold text-success">
                        {note}
                      </span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}

            {/* enterprise strip */}
            <div className="relative w-full overflow-hidden rounded-[30px] bg-[linear-gradient(#e2f5ff_0%,#fff_100%)] p-[30px]">
              <div className="relative z-1 flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex flex-1 flex-col gap-2.5">
                  <h3 className="t-h5">{pricing.enterprise.title}</h3>
                  <p className="t-body-lg max-w-[406px]">{pricing.enterprise.description}</p>
                </div>
                <Button effect="slide" variant="ink" href={pricing.enterprise.cta.href}>{pricing.enterprise.cta.label}</Button>
              </div>
              <Image
                src={assets.pricing.enterprise}
                alt=""
                width={455}
                height={180}
                className="pointer-events-none absolute -right-[50px] -bottom-[40px] w-[455px] max-w-none"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

/** The coupon field, and once a code is accepted, what it gives: a free offer to activate, or a discount on the plans below. */
function CouponBox({
  code,
  onCodeChange,
  applied,
  offer,
  signedIn,
  activating,
  onActivate,
  onRemoveOffer,
  error,
  applying,
  disabled,
  onApply,
  onRemove,
}) {
  if (offer && !applied) {
    return (
      <div
        aria-live="polite"
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2.5 rounded-[16px] bg-[rgba(16,185,129,0.12)] px-5 py-3.5"
      >
        <div className="flex flex-col text-center sm:text-left">
          <span className="text-[16px] leading-[1.3] font-semibold text-success">{offer.code}</span>
          <span className="text-[15px] leading-[1.3] font-medium text-ink">
            1 offer: {offer.offerName}, no card needed.
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Button variant="ink" size="sm" onClick={onActivate} disabled={activating}>
            <Busy busy={activating} label="Activating…">{signedIn ? "Activate" : "Sign up to activate"}</Busy>
          </Button>
          <Button variant="outline" size="sm" onClick={onRemoveOffer} disabled={activating}>
            Use another code
          </Button>
        </div>
      </div>
    );
  }

  if (applied) {
    return (
      <div className="flex flex-col items-center gap-2.5" aria-live="polite">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-[16px] bg-[rgba(16,185,129,0.12)] px-5 py-3.5">
          <div className="flex flex-col text-center sm:text-left">
            <span className="text-[16px] leading-[1.3] font-semibold text-success">
              {applied.code} applied
            </span>
            <span className="text-[15px] leading-[1.3] font-medium text-ink">
              {applied.requiresPaymentMethod ? `1 offer: ${applied.offerName}. Choose a plan below to start it.` : couponSummary(applied)}
              {applied.paymentMethod && ` · Pay with ${METHOD_LABELS[applied.paymentMethod]} to get it`}
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={onRemove} disabled={disabled}>
            Remove
          </Button>
        </div>
        {/* The payment page opens on the plan's full price and only brings the
            offer in once a payment method is being chosen. Saying so here
            keeps the full price from reading as "the code failed". */}
        {!applied.requiresPaymentMethod && (
          <p className="max-w-[560px] text-center text-[14px] leading-[1.4] font-medium text-dim">
            The payment page opens showing the full price. Your discount is applied at the payment
            step{applied.paymentMethod ? `, when you pay with ${METHOD_LABELS[applied.paymentMethod]}` : ""},
            before you are charged.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2" aria-live="polite">
      <form onSubmit={onApply} className="flex flex-wrap items-center justify-center gap-2.5">
        <label htmlFor="pricing-coupon" className="text-[16px] leading-[1.3] font-medium text-dim">
          Have a coupon code?
        </label>
        <input
          id="pricing-coupon"
          type="text"
          value={code}
          onChange={(e) => onCodeChange(e.target.value.toUpperCase())}
          placeholder="Enter code"
          autoComplete="off"
          spellCheck={false}
          maxLength={64}
          aria-invalid={!!error}
          aria-describedby={error ? "pricing-coupon-error" : undefined}
          disabled={applying || disabled}
          className={clsx(
            "w-[190px] rounded-full bg-surface px-5 py-2.5 text-[16px] font-semibold tracking-wide text-ink ring-1 outline-none placeholder:font-medium placeholder:tracking-normal placeholder:text-dim focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-60",
            error ? "ring-danger/40" : "ring-line",
          )}
        />
        <Button type="submit" variant="ink" size="sm" disabled={!code.trim() || applying || disabled}>
          <Busy busy={applying} label="Checking…">Apply</Busy>
        </Button>
      </form>
      {error && (
        <p id="pricing-coupon-error" role="alert" className="text-[14px] leading-[1.3] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function PlanCard({ product, coupon, featured, onSelect, loading, disabled }) {
  const { price } = product;
  const listMinor = price?.discount
    ? Math.round(price.price * (1 - price.discount / 100))
    : price?.price;
  // The coupon comes off whatever the plan already costs.
  const covered = couponCovers(coupon, product.productId);
  const freeFirst = covered && coupon.requiresPaymentMethod;
  const { count, interval } = getBillingPeriod(price);
  const withCoupon = covered ? couponPrice(listMinor, coupon) : null;
  const couponEnds = withCoupon !== null ? couponSpan(coupon) : null;
  const priceMinor = withCoupon ?? listMinor;

  return (
    <div
      className={clsx(
        "flex flex-col gap-[30px] overflow-hidden rounded-[20px] p-[30px]",
        featured ? "bg-[linear-gradient(132deg,#323232_0%,#000_100%)]" : "bg-surface",
      )}
    >
      <div className="flex items-start gap-2.5">
        <div className="flex flex-1 flex-col gap-1.5">
          <h3 className={clsx("t-h5", featured && "text-white")}>{planName(price)}</h3>
          <p
            className={clsx(
              "text-[18px] leading-[1.3] font-medium",
              featured ? "text-grey" : "text-dim",
            )}
          >
            {planTagline(price)}
          </p>
        </div>
        {featured && (
          <span className="rounded-full bg-[linear-gradient(110deg,#406ae4_0%,#5290f4_100%)] px-3.5 py-1.5 text-[14px] leading-[1.3] font-semibold text-white">
            Popular
          </span>
        )}
      </div>

      <div className={clsx("flex gap-1.5", freeFirst ? "flex-col" : "items-center")}>
        <span
          className={clsx(
            "font-display text-[40px] leading-[1.2] font-semibold",
            featured ? "text-white" : "text-ink",
          )}
        >
          {freeFirst ? daysFree(coupon.freeDays) : <RollingPrice value={formatPrice(priceMinor, price?.currency)} />}
        </span>
        <span
          className={clsx(
            "text-[18px] leading-[1.3] font-medium",
            featured ? "text-grey" : "text-dim",
          )}
        >
          {freeFirst && `then ${formatPrice(price.price, price.currency)} `}
          {billingLabel(price)}
        </span>
      </div>

      {(withCoupon !== null || (coupon && !covered)) && (
        <div
          className={clsx(
            "-mt-[18px] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] leading-[1.3] font-medium",
            featured ? "text-grey" : "text-dim",
          )}
        >
          {withCoupon !== null ? (
            <>
              <span className="line-through">{formatPrice(listMinor, price?.currency)}</span>
              <span className="rounded-full bg-[rgba(16,185,129,0.16)] px-2.5 py-0.5 text-[13px] font-semibold tracking-wide text-success">
                {coupon.code}
              </span>
              {couponEnds && (
                <span className="basis-full">
                  For {couponEnds}, then {formatPrice(listMinor, price?.currency)} {billingLabel(price)}
                </span>
              )}
            </>
          ) : (
            <span>{coupon.code} doesn&apos;t apply to this plan.</span>
          )}
        </div>
      )}

      <Button
        variant={featured ? "white" : "ink"}
        onClick={() => onSelect(product)}
        disabled={disabled || loading}
        className="w-full py-[18px]"
      >
        <Busy busy={loading} label="Processing…">{pricing.ctaLabel}</Busy>
      </Button>
      {freeFirst && (
        <p className={clsx("-mt-[14px] text-[14px] leading-[1.4] font-medium", featured ? "text-[#edf1f4]" : "text-dim")}>
          {autopayTerms(coupon.freeDays, { amount: price.price, currency: price.currency, interval, intervalCount: count })}
        </p>
      )}

      <ul className="flex flex-col gap-2.5">
        {product.features?.map((feature) => (
          <li key={feature} className="flex items-start gap-1.5">
            <Image
              src={assets.icons.chevronBlue}
              alt=""
              width={7}
              height={10}
              className="mt-[6px] w-[7px] shrink-0"
            />
            <span
              className={clsx(
                "text-[16px] leading-[1.3] font-medium",
                featured ? "text-[#edf1f4]" : "text-ink",
              )}
            >
              {feature}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Rolls each character when the price string changes. */
function RollingPrice({ value }) {
  const chars = String(value).split("");
  return (
    <span className="inline-flex items-baseline">
      {chars.map((char, i) => (
        <span key={i} className="relative inline-block h-[48px] overflow-hidden align-bottom">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={char}
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "-100%", opacity: 0 }}
              transition={spring(0.45)}
              className="block"
            >
              {char}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

/** Checkout status / error banner shown above the plan cards. */
function StatusBanner({ variant, message, onVerify, verifying, onDismiss, verifyLabel }) {
  const error = variant === "error";
  return (
    <div
      role="status"
      aria-live="polite"
      className={clsx(
        "flex flex-wrap items-center justify-between gap-3 rounded-[16px] px-5 py-4",
        error ? "bg-danger-05 ring-1 ring-danger/20" : "bg-[rgba(64,106,228,0.08)]",
      )}
    >
      <span className={clsx("text-[15px] leading-[1.3] font-medium", error ? "text-danger" : "text-ink")}>
        {message}
      </span>
      <div className="flex items-center gap-2.5">
        {onVerify && (
          <Button variant="ink" size="sm" onClick={onVerify} disabled={verifying}>
            <Busy busy={verifying} label="Checking…">{verifyLabel}</Busy>
          </Button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-full px-4 py-2 text-[14px] font-semibold text-dim ring-1 ring-line hover:text-ink"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
