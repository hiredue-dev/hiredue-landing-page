"use client";

// The desktop's tooltip (components/ui/Tooltip): Provider, Root, Trigger and Content on base-ui.
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import "./Tooltip.css";

const Provider = ({ delay = 200, closeDelay = 80, children, ...rest }) => (
  <BaseTooltip.Provider delay={delay} closeDelay={closeDelay} {...rest}>
    {children}
  </BaseTooltip.Provider>
);

const Root = ({ children, ...rest }) => (
  <BaseTooltip.Root {...rest}>{children}</BaseTooltip.Root>
);

const Trigger = ({ className = "", children, ...rest }) => (
  <BaseTooltip.Trigger
    className={`ui-tooltip__trigger ${className}`.trim()}
    {...rest}
  >
    {children}
  </BaseTooltip.Trigger>
);

const Content = ({
  className = "",
  popupClassName = "",
  side = "top",
  sideOffset = 8,
  align = "center",
  alignOffset,
  showArrow = true,
  arrowClassName = "",
  positionerClassName = "",
  children,
  ...rest
}) => (
  <BaseTooltip.Portal>
    <BaseTooltip.Positioner
      className={positionerClassName || undefined}
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
    >
      <BaseTooltip.Popup
        className={`ui-tooltip__popup ${popupClassName} ${className}`.trim()}
        {...rest}
      >
        {showArrow && (
          <BaseTooltip.Arrow
            className={`ui-tooltip__arrow ${arrowClassName}`.trim()}
          >
            <svg width="14" height="7" viewBox="0 0 14 7" aria-hidden="true">
              <path
                d="M0 0H14L8.06066 5.93934C7.47487 6.52513 6.52513 6.52513 5.93934 5.93934L0 0Z"
                fill="currentColor"
              />
            </svg>
          </BaseTooltip.Arrow>
        )}
        {children}
      </BaseTooltip.Popup>
    </BaseTooltip.Positioner>
  </BaseTooltip.Portal>
);

const Tooltip = {
  Provider,
  Root,
  Trigger,
  Content,
};

export default Tooltip;
