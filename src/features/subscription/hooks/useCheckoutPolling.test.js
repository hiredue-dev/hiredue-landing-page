import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import useCheckoutPolling from "./useCheckoutPolling.js";

const getSubscription = vi.fn();
vi.mock("../services/subscriptionService.js", () => ({ getSubscription: () => getSubscription() }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const autopay = (cancelled) => ({ accessType: "trial", hasActiveSubscription: true, freeCoupon: { autopay: { cancelled } } });

// A wrong yes sends someone off before they have paid; a wrong no leaves them waiting after they approved autopay.
it.each([
  ["a paid plan", { accessType: "paid" }, true],
  ["autopay approved for a coupon", autopay(false), true],
  ["a running trial", { accessType: "trial", hasActiveSubscription: true }, false],
  ["a coupon whose autopay was cancelled before", autopay(true), false],
])("%s : is the checkout confirmed?", async (_label, subscription, confirmed) => {
  getSubscription.mockResolvedValue({ success: true, data: subscription });
  const onActive = vi.fn();
  let hook;
  const Probe = () => {
    hook = useCheckoutPolling({ onActive });
    return null;
  };
  const root = createRoot(document.createElement("div"));
  await act(async () => root.render(createElement(Probe)));
  await act(() => hook.verifyNow());
  expect(onActive).toHaveBeenCalledTimes(confirmed ? 1 : 0);
  await act(async () => root.unmount());
});
