"use client";

// Drop-in replacement for `{Number(value).toLocaleString()}` that animates
// between values instead of snapping — used for stat numbers that update live
// while automation runs (StatTile, the dashboard's StatCard, …). Digits that
// don't change stay put; digits that do smoothly roll/fade to the new value.
// Respects the user's OS-level "reduce motion" setting automatically.
import NumberFlow from '@number-flow/react';

// NumberFlow pads its box vertically (--number-flow-mask-height, ~0.25em) to
// room for the fade mask at the top/bottom edge during a digit roll. Unlike
// its horizontal padding, that vertical padding is never counter-margined —
// so dropped into a `line-height: 1` container it renders visibly taller
// than the plain text it replaces, pushing whatever sits below it down.
// Zeroing it removes that gap; the roll animation itself is unaffected,
// only the (barely perceptible) edge fade goes away.
const TIGHT_STYLE = { '--number-flow-mask-height': '0px' };

const AnimatedNumber = ({ value, style, ...props }) => (
  <NumberFlow value={Number(value || 0)} style={{ ...TIGHT_STYLE, ...style }} {...props} />
);

export default AnimatedNumber;
