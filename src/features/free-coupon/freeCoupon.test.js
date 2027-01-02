import { beforeEach, describe, expect, it, vi } from "vitest";

const getFreeCoupon = vi.fn();
const redeemCoupon = vi.fn();
vi.mock("@/features/subscription/services/subscriptionService.js", () => ({ getFreeCoupon, redeemCoupon }));

const offer = { code: "FREE30", offerName: "free month", freeDays: 30, startsOn: "app_downloaded", description: null };
const ok = (data) => ({ success: true, status: 200, data, error: null });
const refused = (status, error) => ({ success: false, status, data: null, error });
const redeemedStatus = { accessType: "none", freeCoupon: { ...offer, startedAt: null, endsAt: null } };

// Each test gets a fresh page: the module keeps what it knows in memory, and only storage outlives a reload.
let coupon;
const reload = async () => {
  vi.resetModules();
  coupon = await import("./freeCoupon.js");
};

beforeEach(async () => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  getFreeCoupon.mockReset().mockResolvedValue(ok(offer));
  redeemCoupon.mockReset().mockResolvedValue(ok(redeemedStatus));
  await reload();
});

describe("remembering the code in a campaign link", () => {
  it("keeps the code across a reload, such as the return from Google sign-in", async () => {
    coupon.captureCoupon("?utm_source=x&coupon=free30");
    await reload();
    coupon.captureCoupon("?code=abc&state=xyz");
    expect(coupon.heldCode()).toBe("FREE30");
  });

  it("lets the newest code win", () => {
    coupon.captureCoupon("?coupon=FREE30");
    coupon.captureCoupon("?coupon=FREE60");
    expect(coupon.heldCode()).toBe("FREE60");
  });

  it("forgets the code after 30 days", () => {
    coupon.captureCoupon("?coupon=FREE30", 0);
    expect(coupon.heldCode(coupon.MAX_AGE_MS - 1)).toBe("FREE30");
    expect(coupon.heldCode(coupon.MAX_AGE_MS)).toBeNull();
  });

  it.each(["", "?coupon=", "?coupon=<script>", "?coupon=ab", `?coupon=${"A".repeat(65)}`])("ignores %s", (search) => {
    coupon.captureCoupon(search);
    expect(coupon.heldCode()).toBeNull();
  });

  it("does nothing, and does not throw, when storage is blocked", () => {
    const blocked = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() => coupon.captureCoupon("?coupon=FREE30")).not.toThrow();
    expect(coupon.heldCode()).toBeNull();
    blocked.mockRestore();
    full.mockRestore();
  });
});

describe("showing the offer to a signed-out visitor", () => {
  it("has the offer once the lookup says the code is free", async () => {
    coupon.captureCoupon("?coupon=FREE30");
    await coupon.lookUpHeldCoupon();
    expect(coupon.getState().offer).toEqual(offer);
    expect(redeemCoupon).not.toHaveBeenCalled();
  });

  it("asks nothing when no code is held", async () => {
    await coupon.lookUpHeldCoupon();
    expect(getFreeCoupon).not.toHaveBeenCalled();
  });

  it("forgets a code that cannot be used and says why", async () => {
    getFreeCoupon.mockResolvedValue(refused(400, "This coupon code has expired."));
    coupon.captureCoupon("?coupon=FREE30");
    await coupon.lookUpHeldCoupon();
    expect(coupon.heldCode()).toBeNull();
    expect(coupon.getState()).toMatchObject({ offer: null, error: "This coupon code has expired." });
  });

  it("passes a code that is not free on as a discount code, which survives a reload", async () => {
    getFreeCoupon.mockResolvedValue(refused(404, "This is not a free coupon code."));
    coupon.captureCoupon("?coupon=SAVE20");
    await coupon.lookUpHeldCoupon();
    expect(coupon.heldCode()).toBeNull();
    expect(coupon.getState()).toMatchObject({ discountCode: "SAVE20", error: null });
    await reload();
    coupon.captureCoupon("");
    expect(coupon.getState().discountCode).toBe("SAVE20");
  });

  it.each([
    ["the network is down", () => getFreeCoupon.mockRejectedValue(new TypeError("Failed to fetch"))],
    ["too many people asked", () => getFreeCoupon.mockResolvedValue(refused(429, "Too many requests"))],
    ["the server failed", () => getFreeCoupon.mockResolvedValue(refused(500, "Internal server error"))],
  ])("keeps the code and says nothing when %s", async (_label, fail) => {
    fail();
    coupon.captureCoupon("?coupon=FREE30");
    await coupon.lookUpHeldCoupon();
    expect(coupon.heldCode()).toBe("FREE30");
    expect(coupon.getState()).toMatchObject({ offer: null, error: null, discountCode: null });
  });
});

describe("redeeming", () => {
  it("redeems the held code, keeps the answer for the message and forgets the code", async () => {
    coupon.captureCoupon("?coupon=FREE30");
    await coupon.redeemHeldCoupon();
    expect(redeemCoupon).toHaveBeenCalledWith("FREE30");
    expect(coupon.heldCode()).toBeNull();
    expect(coupon.getState()).toMatchObject({ redeemed: redeemedStatus, offer: null, redeeming: false });
  });

  it("does nothing without a held code", async () => {
    await coupon.redeemHeldCoupon();
    expect(getFreeCoupon).not.toHaveBeenCalled();
    expect(redeemCoupon).not.toHaveBeenCalled();
  });

  // Redeeming a discount code answers "not valid", which would throw away a code that works at checkout.
  it("never redeems an ordinary discount code", async () => {
    getFreeCoupon.mockResolvedValue(refused(404, "This is not a free coupon code."));
    coupon.captureCoupon("?coupon=SAVE20");
    await coupon.redeemHeldCoupon();
    expect(redeemCoupon).not.toHaveBeenCalled();
    expect(coupon.getState().discountCode).toBe("SAVE20");
  });

  // Someone who took the last use and opens the link again would otherwise read that their own coupon is used up.
  it("still redeems when the lookup refuses a free code, because the account may already hold it", async () => {
    getFreeCoupon.mockResolvedValue(refused(400, "This coupon code has been fully used."));
    coupon.captureCoupon("?coupon=FREE30");
    await coupon.redeemHeldCoupon();
    expect(coupon.getState()).toMatchObject({ redeemed: redeemedStatus, error: null });
  });

  it("forgets a code the account cannot use and says why", async () => {
    redeemCoupon.mockResolvedValue(refused(400, "This coupon is for new HireDue accounts only."));
    coupon.captureCoupon("?coupon=FREE30");
    await coupon.redeemHeldCoupon();
    expect(coupon.heldCode()).toBeNull();
    expect(coupon.getState()).toMatchObject({ error: "This coupon is for new HireDue accounts only.", offer: null, redeemed: null });
  });

  it.each([
    ["the network is down", () => redeemCoupon.mockRejectedValue(new TypeError("Failed to fetch"))],
    ["the account is not there yet", () => redeemCoupon.mockResolvedValue(refused(409, "Your account is not ready yet."))],
    ["the session ran out", () => redeemCoupon.mockResolvedValue(refused(401, "Unauthorized"))],
    ["the server failed", () => redeemCoupon.mockResolvedValue(refused(500, "Internal server error"))],
  ])("keeps the code and the offer for another try when %s", async (_label, fail) => {
    fail();
    coupon.captureCoupon("?coupon=FREE30");
    await expect(coupon.redeemHeldCoupon()).resolves.toBeUndefined();
    expect(coupon.heldCode()).toBe("FREE30");
    expect(coupon.getState()).toMatchObject({ offer, failed: true, redeeming: false, error: null });
  });

  it("sends one request when asked twice at once", async () => {
    coupon.captureCoupon("?coupon=FREE30");
    await Promise.all([coupon.redeemHeldCoupon(), coupon.redeemHeldCoupon()]);
    expect(redeemCoupon).toHaveBeenCalledTimes(1);
  });

  it("does not forget a newer code that arrived while the older one was being redeemed", async () => {
    coupon.captureCoupon("?coupon=FREE30");
    redeemCoupon.mockImplementation(async () => {
      coupon.captureCoupon("?coupon=FREE60");
      return ok(redeemedStatus);
    });
    await coupon.redeemHeldCoupon();
    expect(coupon.heldCode()).toBe("FREE60");
  });
});

describe("a coupon that requires a payment method", () => {
  const autopayOffer = { ...offer, requiresPaymentMethod: true, planIds: null };
  const onAccount = { accessType: "trial", freeCoupon: { ...offer, autopay: { cancelled: false } } };
  beforeEach(() => {
    getFreeCoupon.mockResolvedValue(ok(autopayOffer));
    coupon.captureCoupon("?coupon=FREE30");
  });

  // Redeeming one is always refused, and a refusal throws the code away.
  it("is never redeemed by signing in, and stays held with its offer", async () => {
    await coupon.redeemHeldCoupon();
    await coupon.redeemHeldCoupon();
    expect(redeemCoupon).not.toHaveBeenCalled();
    expect(coupon.heldCode()).toBe("FREE30");
    expect(coupon.getState()).toMatchObject({ offer: autopayOffer, redeeming: false, error: null });
  });

  it("is forgotten once the subscription shows it, and not by any other status", async () => {
    await coupon.lookUpHeldCoupon();
    for (const status of [null, { accessType: "none" }, { accessType: "trial", freeCoupon: { code: "OTHER" } }]) coupon.settleHeldCoupon(status);
    expect(coupon.heldCode()).toBe("FREE30");
    coupon.settleHeldCoupon(onAccount);
    expect(coupon.heldCode()).toBeNull();
    expect(coupon.getState()).toMatchObject({ offer: null, redeemed: onAccount });
  });

  // Whoever took the last use would otherwise read that their own coupon is used up.
  it("is not reported as used up to the account that has it", async () => {
    getFreeCoupon.mockResolvedValue(refused(400, "This coupon code has been fully used."));
    redeemCoupon.mockResolvedValue(refused(400, "Choose a plan and add a payment method to use this coupon."));
    await coupon.redeemHeldCoupon();
    expect(coupon.getState().error).toBe("This coupon code has been fully used.");
    coupon.settleHeldCoupon(onAccount);
    expect(coupon.getState()).toMatchObject({ error: null, redeemed: onAccount });
  });

  // Ordinary free coupons are settled by redeeming them, whatever the status says meanwhile.
  it("does not change how an ordinary free coupon is forgotten", async () => {
    getFreeCoupon.mockResolvedValue(ok(offer));
    await coupon.lookUpHeldCoupon();
    coupon.settleHeldCoupon({ accessType: "trial", freeCoupon: offer });
    expect(coupon.heldCode()).toBe("FREE30");
  });
});
