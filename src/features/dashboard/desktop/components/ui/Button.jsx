"use client";

// The desktop's button (components/ui/Button): variants primary/secondary/outline/destructive/tab/icon, sizes xs–xl.
import { Button as BaseButton } from "@base-ui/react/button";
import { LoaderCircle } from "lucide-react";
import "./Button.css";

const Button = ({
  children,
  className = "",
  variant = "primary",
  size = "md",
  fullWidth = false,
  type = "button",
  disabled = false,
  loading = false,
  ...rest
}) => {
  const classes = [
    "ui-button",
    `ui-button--${variant}`,
    variant !== "icon" && `ui-button--size-${size}`,
    fullWidth && "ui-button--full-width",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <BaseButton
      type={type}
      disabled={disabled || loading}
      className={classes}
      {...rest}
    >
      {loading ? (
        <LoaderCircle size="1em" className="ui-button__spinner" aria-hidden="true" />
      ) : (
        children
      )}
    </BaseButton>
  );
};

export default Button;
