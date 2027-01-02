/**
 * Holds the free coupon a visitor arrived with until their account can have it.
 *
 * A campaign link looks like https://hiredue.com/?coupon=FREE30. The code stays in localStorage for 30 days, so it survives a refresh and the Google sign-in round trip, and the newest link wins.
 * What the page shows about it (the offer, the result, the reason it was refused) lives in memory; useFreeCoupon reads it.
 *
 * A coupon that requires a payment method is not redeemed: it is used by choosing a plan in the pricing section, so its code stays held until the account shows it.
 *
 * It never decides whether a code is valid. The backend does, and only its final answers (200, 400, 404) make the code go away.
 */

import { getFreeCoupon, redeemCoupon } from "@/features/subscription/services/subscriptionService.js";

export const STORAGE_KEY = "hd_free_coupon";
// Only this tab: a discount code someone never used should not fill the box a month later.
const DISCOUNT_KEY = "hd_discount_code";
export const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

// The backend's own format for a code.
const CODE = /^[A-Z0-9][A-Z0-9_-]{2,63}$/;

const INITIAL = {
  /** What the held code gives: {code, offerName, freeDays, startsOn, description, requiresPaymentMethod, planIds}. */
  offer: null,
  redeeming: false,
  /** The last redeem did not reach an answer. The code is still held. */
  failed: false,
  /** The subscription status the redeem answered with. */
  redeemed: null,
  /** Why the code was refused, in words the backend wrote for the customer. */
  error: null,
  /** The code `error` is about. */
  refusedCode: null,
  /** A code from a link that is not a free coupon, for the pricing section's box. */
  discountCode: null,
};

let state = INITIAL;
const listeners = new Set();

export const getState = () => state;
export const getServerState = () => INITIAL;

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function update(changes) {
  state = { ...state, ...changes };
  listeners.forEach((listener) => listener());
}

// Blocked storage (some privacy modes) throws on access. The code then lasts only as long as the page.
function attempt(operation) {
  try {
    return operation();
  } catch {
    return null;
  }
}

const normalise = (raw) => {
  const code = String(raw ?? "").trim().toUpperCase();
  return CODE.test(code) ? code : null;
};

/** The code waiting to be redeemed, or null. */
export function heldCode(now = Date.now()) {
  return attempt(() => {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    if (!stored) return null;
    const fresh = typeof stored.capturedAt === "number" && now - stored.capturedAt < MAX_AGE_MS;
    return fresh ? normalise(stored.code) : null;
  });
}

function hold(code, now = Date.now()) {
  attempt(() => window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ code, capturedAt: now })));
}

// Only the code that was answered: a newer link may have replaced it meanwhile.
function forget(code) {
  if (heldCode() === code) attempt(() => window.localStorage.removeItem(STORAGE_KEY));
}

/** Keeps a code for the pricing section's box, or clears it with null. */
export function setDiscountCode(code) {
  attempt(() => (code ? window.sessionStorage.setItem(DISCOUNT_KEY, code) : window.sessionStorage.removeItem(DISCOUNT_KEY)));
  if (state.discountCode !== code) update({ discountCode: code });
}

/** Holds the code in a page's query string, if it has one. */
export function captureCoupon(search, now = Date.now()) {
  const code = normalise(new URLSearchParams(search).get("coupon"));
  if (code) hold(code, now);
  const discountCode = attempt(() => window.sessionStorage.getItem(DISCOUNT_KEY));
  if (discountCode) update({ discountCode });
}

/** Holds an offer already looked up, when someone types its code and asks for it. */
export function holdOffer(offer) {
  hold(offer.code);
  update({ offer, error: null, failed: false });
}

/** Lets go of the held code and its offer. */
export function dropOffer() {
  if (!state.offer) return;
  forget(state.offer.code);
  update({ offer: null });
}

/**
 * What the backend says about a code, as `kind`:
 * free (with `offer`), refused (a free coupon unusable here or now, with `reason`), not_free, or unknown (no answer, so ask again later).
 */
export async function findFreeCoupon(code) {
  try {
    const response = await getFreeCoupon(code);
    if (response.success && response.data) return { kind: "free", offer: response.data };
    if (response.status === 404) return { kind: "not_free" };
    if (response.status === 400) return { kind: "refused", reason: response.error || "This coupon code cannot be used." };
  } catch {
    // No connection is the same as no answer.
  }
  return { kind: "unknown" };
}

function passOnAsDiscount(code) {
  forget(code);
  setDiscountCode(code);
}

function refuse(code, reason) {
  forget(code);
  update({ offer: null, error: reason, refusedCode: code });
}

/** Signed out: finds out what the held code offers, so the page can say so. */
export async function lookUpHeldCoupon() {
  const code = heldCode();
  if (!code) return;
  const found = await findFreeCoupon(code);
  if (found.kind === "free") update({ offer: found.offer });
  else if (found.kind === "not_free") passOnAsDiscount(code);
  else if (found.kind === "refused") refuse(code, found.reason);
}

async function redeem() {
  const code = heldCode();
  if (!code) return;
  if (state.offer?.code === code && state.offer.requiresPaymentMethod) return;
  update({ redeeming: true, failed: false, error: null });
  try {
    let lookupReason = null;
    if (state.offer?.code !== code) {
      const found = await findFreeCoupon(code);
      if (found.kind === "not_free") passOnAsDiscount(code);
      if (found.kind === "not_free" || found.kind === "unknown") return;
      update({ offer: found.offer ?? null });
      if (found.offer?.requiresPaymentMethod) return;
      lookupReason = found.reason;
    }
    // A code the lookup refused is still sent: the account may already hold it, and then redeeming it again succeeds.
    const response = await redeemCoupon(code);
    if (response.success && response.data) {
      forget(code);
      update({ offer: null, redeemed: response.data });
    } else if (response.status === 400) {
      // The lookup's reason first: for a coupon that requires a payment method, redeeming only ever answers "choose a plan".
      refuse(code, lookupReason || response.error || "This coupon code cannot be used.");
    } else {
      update({ failed: true });
    }
  } catch {
    update({ failed: true });
  } finally {
    update({ redeeming: false });
  }
}

let inFlight = null;

/** Signed in, with an account on the backend: puts the held coupon on it. Never throws, so it cannot break a sign-in. */
export function redeemHeldCoupon() {
  inFlight ??= redeem().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/** Takes a fresh subscription status. A coupon that requires a payment method is on the account once the status shows it, which is when its code is done with. */
export function settleHeldCoupon(status) {
  const code = status?.freeCoupon?.code;
  const isHeld = state.offer?.requiresPaymentMethod && state.offer.code === code;
  // Refused as used up, although this account is one of those that used it.
  if (!code || !(isHeld || state.refusedCode === code)) return;
  forget(code);
  update({ offer: null, error: null, refusedCode: null, redeemed: status });
}

/** Takes the result or the refusal off the page, when it is dismissed or the person signs out. */
export function clearCouponResult() {
  update({ redeemed: null, error: null, refusedCode: null });
}
