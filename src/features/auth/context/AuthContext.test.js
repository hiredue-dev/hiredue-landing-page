import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const calls = [];
const answers = {};
const answer = (name) => async () => {
  calls.push(name);
  if (answers[name] instanceof Error) throw answers[name];
  return answers[name];
};
vi.mock("@/features/subscription/services/subscriptionService.js", () => ({
  getFreeCoupon: () => answer("lookup")(),
  redeemCoupon: () => answer("redeem")(),
  getSubscription: () => answer("subscription")(),
}));
vi.mock("../services/userService.js", () => ({ createUserInCloud: () => answer("createUser")() }));
vi.mock("../services/authService.js", () => ({ signIn: () => answer("signIn")() }));
vi.mock("@/lib/analytics", () => ({ EVENTS: {}, trackEvent: () => {} }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const ok = (data = {}) => ({ success: true, status: 200, data });
const claims = { email: "a@example.com", name: "A", sub: "sub-1", phoneNumber: "+911234567890" };

let auth;
let root;
let coupon;

async function open({ signedIn = false, held = true } = {}) {
  vi.resetModules();
  coupon = await import("@/features/free-coupon/freeCoupon.js");
  const { AuthProvider, useAuth } = await import("./AuthContext.jsx");
  if (held) coupon.captureCoupon("?coupon=FREE30");
  if (signedIn) window.localStorage.setItem("hd_access_token", "token");
  const Probe = () => {
    auth = useAuth();
    return null;
  };
  root = createRoot(document.createElement("div"));
  await act(async () => root.render(createElement(AuthProvider, null, createElement(Probe))));
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  calls.length = 0;
  Object.assign(answers, {
    lookup: ok({ code: "FREE30", offerName: "free month", freeDays: 30, startsOn: "app_downloaded" }),
    redeem: ok({ accessType: "none", freeCoupon: { offerName: "free month", startsOn: "app_downloaded" } }),
    subscription: ok({ accessType: "none" }),
    createUser: ok(),
    signIn: ok(),
  });
});

afterEach(() => act(async () => root.unmount()));

describe("redeeming a held coupon as part of signing in", () => {
  // The backend cannot put a coupon on an account that does not exist yet.
  it("waits for the account to exist, and comes before the subscription is read", async () => {
    await open();
    calls.length = 0;
    await act(() => auth.loginWithGoogle({}, claims));
    expect(calls).toEqual(["createUser", "redeem", "subscription"]);

    await act(async () => root.unmount());
    await open();
    calls.length = 0;
    await act(() => auth.completeSignup({ id: "sub-1", email: "a@example.com", fullName: "A", phoneNumber: "", password: "x" }));
    expect(calls).toEqual(["signIn", "createUser", "redeem", "subscription"]);
  });

  it("happens on email sign-in too", async () => {
    await open();
    calls.length = 0;
    await act(() => auth.login({ email: "a@example.com", password: "x" }));
    expect(calls).toEqual(["signIn", "redeem", "subscription"]);
  });

  it("happens when someone already signed in opens the link", async () => {
    await open({ signedIn: true });
    expect(calls).toEqual(["lookup", "redeem", "subscription"]);
    expect(auth.isLoading).toBe(false);
  });

  // The Google callback page throws the tokens away when loginWithGoogle throws.
  it("never fails the sign-in", async () => {
    await open();
    answers.redeem = new TypeError("Failed to fetch");
    await act(() => auth.loginWithGoogle({}, claims));
    expect(auth.isAuthenticated).toBe(true);
    expect(coupon.heldCode()).toBe("FREE30");
  });

  // Storing the Google tokens announces a sign-in before POST /user has run; redeeming then would get a final refusal and lose the code.
  it("does not start when tokens are stored but the account may not exist", async () => {
    await open();
    calls.length = 0;
    window.localStorage.setItem("hd_access_token", "token");
    await act(async () => window.dispatchEvent(new CustomEvent("auth:stateChanged")));
    expect(calls).toEqual(["subscription"]);
  });

  it("does not redeem when the account could not be created", async () => {
    await open();
    answers.createUser = { success: false, status: 500, error: "down" };
    await act(async () => {
      await expect(auth.loginWithGoogle({}, claims)).rejects.toThrow("down");
    });
    expect(calls).not.toContain("redeem");
    expect(coupon.heldCode()).toBe("FREE30");
  });

  it("leaves a coupon that requires a payment method for the pricing section", async () => {
    answers.lookup = ok({ code: "FREE30", offerName: "free month", freeDays: 30, requiresPaymentMethod: true });
    await open();
    calls.length = 0;
    await act(() => auth.completeSignup({ id: "sub-1", email: "a@example.com", fullName: "A", phoneNumber: "", password: "x" }));
    expect(calls).toEqual(["signIn", "createUser", "subscription"]);
    expect(coupon.heldCode()).toBe("FREE30");

    answers.subscription = ok({ accessType: "trial", freeCoupon: { code: "FREE30" } });
    await act(() => auth.refreshSubscription());
    expect(coupon.heldCode()).toBeNull();
  });

  it("only looks the offer up for a signed-out visitor", async () => {
    await open();
    expect(calls).toEqual(["lookup"]);
  });

  it("asks nothing when no code is held", async () => {
    await open({ held: false });
    expect(calls).toEqual([]);
  });
});

describe("loading the subscription", () => {
  // A read that began before the coupon was redeemed can come back last, and would put the old status back.
  it("ignores an older answer that arrives after a newer one", async () => {
    await open({ held: false });
    let finishOld;
    answers.subscription = new Promise((resolve) => {
      finishOld = () => resolve(ok({ accessType: "none" }));
    });
    const old = auth.refreshSubscription();
    answers.subscription = ok({ accessType: "trial" });
    await act(() => auth.refreshSubscription());
    await act(async () => {
      finishOld();
      await old;
    });
    expect(auth.subscription.accessType).toBe("trial");
  });
});
