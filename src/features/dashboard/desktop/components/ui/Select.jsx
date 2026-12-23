"use client";

// The desktop's dropdown (components/ui/Select): base-ui Select with the desktop's trigger, popup and items.
import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import "./Select.css";

const Select = ({
  value,
  defaultValue,
  onValueChange,
  items = [],
  placeholder = "Select an option",
  label,
  disabled,
  className = "",
  popupClassName = "",
  size = "md",
  error,
  ...rest
}) => {
  return (
    <BaseSelect.Root
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      disabled={disabled}
      items={items}
      {...rest}
    >
      {label && <span className="ui-select__label">{label}</span>}

      <BaseSelect.Trigger
        className={`ui-select__trigger ui-select__trigger--${size}${error ? " ui-select__trigger--invalid" : ""} ${className}`.trim()}
        aria-invalid={error ? true : undefined}
      >
        <BaseSelect.Value className="ui-select__value">
          {(val) => {
            const match = items.find((it) =>
              typeof it === "object" ? it.value === val : it === val,
            );
            if (match === undefined || match === null || match === "") {
              return <span className="ui-select__placeholder">{placeholder}</span>;
            }
            return typeof match === "object" ? match.label : match;
          }}
        </BaseSelect.Value>
        <BaseSelect.Icon className="ui-select__icon">
          <ChevronDown size="1em" strokeWidth={2.25} />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>

      {error && <span className="ui-select__error">{error}</span>}

      <BaseSelect.Portal>
        <BaseSelect.Positioner
          className="ui-select__positioner"
          sideOffset={6}
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup className={`ui-select__popup ${popupClassName}`.trim()}>
            <BaseSelect.Arrow className="ui-select__arrow">
              <svg width="20" height="10" viewBox="0 0 20 10" fill="none">
                <path
                  d="M0 10 L10 0 L20 10 Z"
                  fill="currentColor"
                  className="ui-select__arrow-fill"
                />
              </svg>
            </BaseSelect.Arrow>

            {items.map((it, i) => {
              const option =
                typeof it === "object" ? it : { value: it, label: it };
              return (
                <BaseSelect.Item
                  key={option.value ?? i}
                  value={option.value}
                  disabled={option.disabled}
                  className="ui-select__item"
                  style={{ "--ui-select-item-index": i }}
                >
                  <span className="ui-select__item-accent" aria-hidden="true" />
                  <BaseSelect.ItemIndicator className="ui-select__item-indicator">
                    <Check size="1em" strokeWidth={2.5} />
                  </BaseSelect.ItemIndicator>
                  <BaseSelect.ItemText className="ui-select__item-text">
                    {option.label}
                  </BaseSelect.ItemText>
                  {option.hint && (
                    <span className="ui-select__item-hint">{option.hint}</span>
                  )}
                </BaseSelect.Item>
              );
            })}
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
};

export default Select;
