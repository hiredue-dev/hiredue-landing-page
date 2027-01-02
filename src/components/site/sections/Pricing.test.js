import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = { isAuthenticated: true, isLoading: false, refreshSubscription: vi.fn(async () => null) };
const showModal = vi.fn();
const api = { getFreeCoupon: vi.fn(), redeemCoupon: vi.fn(), validateCoupon: vi.fn(), createCheckout: vi.fn() };
const plan = { productId: "plan_month", currency: "INR", price: { price: 99900, currency: "INR", payment_frequency_interval: "month", payment_frequency_count: 1 } };
let plans = [plan];

vi.hoisted(() => {
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("@/features/auth/context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("@/features/auth/components/FloatingAuthModal.jsx", () => ({ useAuthModal: () => ({ showModal }) }));
vi.mock("@/features/subscription/hooks/useCheckoutPolling", () => ({ default: () => ({ polling: false, start: vi.fn() }) }));
vi.mock("@/features/subscription/services/subscriptionService", () => ({
  getFreeCoupon: (...a) => api.getFreeCoupon(...a),
  redeemCoupon: (...a) => api.redeemCoupon(...a),
  validateCoupon: (...a) => api.validateCoupon(...a),
  createCheckout: (...a) => api.createCheckout(...a),
  getProducts: async () => ({ success: true, data: null }),
  sortPlans: () => plans,
}));

let Pricing;
let coupon;

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const offer = { code: "FREE30", offerName: "free month", freeDays: 30, startsOn: "app_downloaded", description: null };
const ok = (data) => ({ success: true, status: 200, data });
const refused = (status, error) => ({ success: false, status, data: null, error });

let box;
let root;
const button = (label) => [...box.querySelectorAll("button")].find((b) => b.textContent.includes(label));
const press = (label) => act(async () => button(label).click());
const type = (value) =>
  act(async () => {
    const input = box.querySelector("#pricing-coupon");
    // React tracks the value itself, so it has to be set through the native setter for the change to count.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
const open = () => act(async () => root.render(createElement(Pricing, { initialPlans: plans })));

beforeEach(async () => {
  // A held offer lives in the module, so each test gets a fresh page.
  vi.resetModules();
  coupon = await import("@/features/free-coupon/freeCoupon.js");
  ({ Pricing } = await import("./Pricing.jsx"));
  auth.isAuthenticated = true;
  plans = [plan];
  window.localStorage.clear();
  window.sessionStorage.clear();
  showModal.mockClear();
  api.getFreeCoupon.mockReset().mockResolvedValue(ok(offer));
  api.redeemCoupon.mockReset().mockResolvedValue(ok({ accessType: "none" }));
  api.validateCoupon.mockReset().mockResolvedValue(ok({ valid: true, code: "SAVE20", discountType: "percent", discountValue: 20 }));
  api.createCheckout.mockReset().mockResolvedValue(ok({ checkoutUrl: "https://pay.test" }));
  vi.spyOn(window, "open").mockReturnValue(null);
  box = document.body.appendChild(document.createElement("div"));
  root = createRoot(box);
});

afterEach(async () => {
  await act(async () => root.unmount());
  box.remove();
  vi.restoreAllMocks();
});

describe("a free coupon typed in the pricing box", () => {
  it("shows its offer and is redeemed by Activate, without the discount check", async () => {
    await open();
    await type("free30");
    await press("Apply");
    expect(box.textContent).toContain("1 offer: free month, no card needed.");
    expect(api.redeemCoupon).not.toHaveBeenCalled();
    await press("Activate");
    expect(api.redeemCoupon).toHaveBeenCalledWith("FREE30");
    expect(api.validateCoupon).not.toHaveBeenCalled();
  });

  it("works signed out and without a plan that takes coupons: the code is held through the sign-up", async () => {
    auth.isAuthenticated = false;
    plans = [{ ...plan, productId: "pdt_dodo" }];
    await open();
    await type("FREE30");
    await press("Apply");
    await press("Sign up to activate");
    expect(showModal).toHaveBeenCalledWith({ view: "signup", redirectTo: "/#pricing" });
    expect(coupon.heldCode()).toBe("FREE30");
    expect(api.redeemCoupon).not.toHaveBeenCalled();
  });

  // The checkout refuses a free code, so sending it would make the purchase fail.
  it.each([
    ["a usable one", () => ok(offer)],
    ["an expired one", () => refused(400, "This coupon code has expired.")],
  ])("is never sent with a purchase, typed but not applied: %s", async (_label, answer) => {
    api.getFreeCoupon.mockResolvedValue(answer());
    await open();
    await type("FREE30");
    await press("Get started");
    expect(api.createCheckout).toHaveBeenCalledWith("plan_month", "");
  });
});

describe("a discount code in the pricing box", () => {
  beforeEach(() => api.getFreeCoupon.mockResolvedValue(refused(404, "This is not a free coupon code.")));

  it("is checked and applied as before", async () => {
    await open();
    await type("SAVE20");
    await press("Apply");
    expect(api.validateCoupon).toHaveBeenCalledWith("plan_month", "SAVE20");
    expect(box.textContent).toContain("SAVE20 applied");
  });

  it("is still sent with a purchase when typed but not applied", async () => {
    await open();
    await type("SAVE20");
    await press("Get started");
    expect(api.createCheckout).toHaveBeenCalledWith("plan_month", "SAVE20");
  });

  it("is filled in when it came from a campaign link", async () => {
    coupon.setDiscountCode("SAVE20");
    await open();
    expect(box.querySelector("#pricing-coupon").value).toBe("SAVE20");
  });

  // Dropping the code silently would charge the full price to someone who typed a good one.
  it("stops the purchase when nobody can say what the code is", async () => {
    api.getFreeCoupon.mockRejectedValue(new TypeError("Failed to fetch"));
    await open();
    await type("SAVE20");
    await press("Get started");
    expect(api.createCheckout).not.toHaveBeenCalled();
    expect(box.textContent).toContain("We couldn't check your coupon code just now.");
  });
});
