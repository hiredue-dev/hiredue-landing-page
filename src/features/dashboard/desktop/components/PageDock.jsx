"use client";

import { useRef } from 'react';
import {
  motion as Motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../../shadcn/tooltip.jsx';

// Floating dock used to switch sections within a page (Jobs platforms, Settings
// tabs). Overlays the content rather than sitting below it, so the list or form
// above keeps the full height of the page and scrolls underneath.
//
// Every item carries a permanently visible caption under its icon. The icons
// alone were not self-explanatory — a plug, a sliders bar and a calendar all
// read as "settings-ish" — and a tooltip only helps a user who already suspects
// the button is worth hovering. The caption is deliberately the quietest thing
// in the dock: fixed at 10px whatever the icon is doing, muted until its
// section is active, so the magnification still carries the visual interest.
//
// items: [{ key, label, icon, caption?, badge?, tag? }]
//   label   — full name; used for the tooltip and the accessible name
//   caption — shorter text for under the icon (defaults to `label`). Pass this
//             when the full label is too long to sit under a 48px circle.
//   tag     — short marker pinned to the icon's top-right corner ("Beta").

// Sizes are px, not rem: this app's root font-size is viewport-scaled (see
// index.css), and the magnification maths needs to agree with the pixel
// distances read off getBoundingClientRect.
const BASE_SIZE = 48;
const MAX_SIZE = 74;
const BASE_ICON = 20;
const MAX_ICON = 30;
// How far the cursor's influence reaches — wide enough that neighbours lift
// too, which is what reads as a wave rather than a single popping button.
const INFLUENCE = 130;

// Gap between an icon at rest and the pill edge.
const DOCK_PADDING = 8;
// Horizontal end padding is much larger than the vertical, and has to be: the
// pill is a stadium, so near its bottom — exactly where the captions sit — the
// rounded end cuts ~17px inward. At the old 8px the first and last captions
// crossed outside the pill entirely (worst on the 3-item Jobs dock, where the
// caption is wider than its icon). This keeps them inside the curve.
const DOCK_END_PADDING = 24;

// The caption strip. Fixed px like everything else here, and NOT part of the
// magnification: growing the text with the icon turned the labels into a jumpy
// mess, and re-flowed the row on every pointer move. Held constant, the caption
// reads as a static legend the icons animate above.
const CAPTION_SIZE = 10;
const CAPTION_LINE = 1.2;
const CAPTION_GAP = 6;
const CAPTION_BLOCK = Math.round(CAPTION_SIZE * CAPTION_LINE) + CAPTION_GAP;

const SPRING = { mass: 0.1, stiffness: 170, damping: 14 };

const DockItem = ({ item, isActive, onSelect, mouseX, magnify }) => {
  const ref = useRef(null);

  // Signed distance from the cursor to this item's centre.
  const distance = useTransform(mouseX, (x) => {
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds) return INFLUENCE * 2;
    return x - bounds.x - bounds.width / 2;
  });

  const sizeTarget = useTransform(
    distance,
    [-INFLUENCE, 0, INFLUENCE],
    [BASE_SIZE, MAX_SIZE, BASE_SIZE],
    { clamp: true },
  );
  const iconTarget = useTransform(
    distance,
    [-INFLUENCE, 0, INFLUENCE],
    [BASE_ICON, MAX_ICON, BASE_ICON],
    { clamp: true },
  );

  const size = useSpring(sizeTarget, SPRING);
  const iconSize = useSpring(iconTarget, SPRING);

  const Icon = item.icon;
  const caption = item.caption ?? item.label;
  // Reduced motion (or no pointer tracking) falls back to fixed sizes so the
  // dock is still perfectly usable, just static.
  const sizeStyle = magnify ? { width: size, height: size } : { width: BASE_SIZE, height: BASE_SIZE };
  const iconStyle = magnify
    ? { width: iconSize, height: iconSize }
    : { width: BASE_ICON, height: BASE_ICON };

  const button = (
    <Motion.button
      ref={ref}
      type="button"
      onClick={() => onSelect(item.key)}
      aria-pressed={isActive}
      aria-label={item.tag ? `${item.label} (${item.tag})` : item.label}
      style={sizeStyle}
      className={`grid shrink-0 place-items-center rounded-full ${
        isActive ? 'bg-accent' : 'hover:bg-accent/60'
      }`}
    >
      <Motion.span style={iconStyle} className="grid place-items-center">
        <Icon className={`size-full ${isActive ? 'text-foreground' : 'text-muted-foreground'}`} />
      </Motion.span>
    </Motion.button>
  );

  // The tooltip now only earns its place when it says something the caption
  // does not — a badge, or a full label that had to be shortened to fit. For a
  // plain item it would just repeat the words already sitting under the icon.
  const tooltipText = item.badge
    ? `${item.label} · ${item.badge}`
    : caption !== item.label
      ? item.label
      : null;

  return (
    // Bottom-anchored column: the caption holds the floor while the button
    // magnifies upward out of the pill, exactly as the bare icon used to.
    <div
      className="flex shrink-0 flex-col items-center"
      style={{ marginBottom: DOCK_PADDING, minWidth: BASE_SIZE }}
    >
      <div className="relative">
        {tooltipText ? (
          <Tooltip>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent side="top" sideOffset={10}>
              {tooltipText}
            </TooltipContent>
          </Tooltip>
        ) : (
          button
        )}
        {/* Pinned to the button's corner, so it rides the magnification.
            pointer-events-none keeps it from stealing the button's click. */}
        {item.tag && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -top-1 rounded-full bg-amber-100 px-1.5 py-px font-bold uppercase tracking-wide text-amber-700 ring-1 ring-amber-300"
            style={{ fontSize: 8, lineHeight: 1.3 }}
          >
            {item.tag}
          </span>
        )}
      </div>
      <span
        aria-hidden="true"
        style={{
          fontSize: CAPTION_SIZE,
          lineHeight: CAPTION_LINE,
          marginTop: CAPTION_GAP,
        }}
        className={`whitespace-nowrap px-1 tracking-tight ${
          isActive ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground'
        }`}
      >
        {caption}
      </span>
    </div>
  );
};

const PageDock = ({ items, value, onChange }) => {
  // Parked far off-axis so every item sits at its base size until the cursor
  // actually enters the dock.
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY);
  const reduceMotion = useReducedMotion();

  return (
    <div className="hd-ui pointer-events-none absolute inset-x-0 bottom-8 z-20 flex justify-center">
      <TooltipProvider delayDuration={80}>
        <div
          onMouseMove={(e) => mouseX.set(e.clientX)}
          onMouseLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
          // Fixed height, and items anchored to the bottom: magnified icons
          // rise *out* of the pill instead of inflating it. Letting the pill
          // grow with them made the whole surface pump up and down on hover.
          // The caption strip is reserved here rather than left to the content,
          // so the pill height stays independent of the animating icons.
          style={{ height: BASE_SIZE + CAPTION_BLOCK + DOCK_PADDING * 2 }}
          // Transparent surface: the blur and hairline border do the work, so
          // the page reads through the dock instead of behind a white slab.
          className="pointer-events-auto flex items-end gap-1 rounded-full border border-white/40 bg-transparent shadow-[0_8px_32px_rgba(15,23,42,0.14)] backdrop-blur-xl backdrop-saturate-150"
        >
          <span style={{ width: DOCK_END_PADDING }} aria-hidden="true" />
          {items.map((item) => (
            <DockItem
              key={item.key}
              item={item}
              isActive={value === item.key}
              onSelect={onChange}
              mouseX={mouseX}
              magnify={!reduceMotion}
            />
          ))}
          <span style={{ width: DOCK_END_PADDING }} aria-hidden="true" />
        </div>
      </TooltipProvider>
    </div>
  );
};

export default PageDock;
