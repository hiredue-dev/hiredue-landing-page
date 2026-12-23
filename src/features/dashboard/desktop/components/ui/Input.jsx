"use client";

// The desktop's text input (components/ui/Input): label, field, slot, description and error, on base-ui's Field.
import { Field } from "@base-ui/react/field";
import { Input as BaseInput } from "@base-ui/react/input";
import "./Input.css";

const Input = ({
  label,
  description,
  error,
  rightSlot,
  className = "",
  validate,
  validationMode,
  validationDebounceTime,
  ...inputProps
}) => (
  <Field.Root
    className={`ui-input__root ${className}`.trim()}
    // An error passed in marks the field invalid itself; base-ui otherwise only shows Field.Error for its own validity checks, so the message never appeared.
    invalid={error ? true : undefined}
    validate={validate}
    validationMode={validationMode}
    validationDebounceTime={validationDebounceTime}
  >
    {label && (
      <Field.Label className="ui-input__label">
        {label}
        {inputProps.required && (
          <span aria-hidden="true" className="ui-input__required">
            *
          </span>
        )}
      </Field.Label>
    )}
    <div className="ui-input__wrapper">
      <BaseInput
        className={`ui-input__control${rightSlot ? " ui-input__control--with-slot" : ""}`}
        {...inputProps}
      />
      {rightSlot && <div className="ui-input__slot">{rightSlot}</div>}
    </div>
    {description && (
      <Field.Description className="ui-input__description">
        {description}
      </Field.Description>
    )}
    {error ? (
      <Field.Error className="ui-input__error" match>
        {error}
      </Field.Error>
    ) : validate ? (
      <Field.Error className="ui-input__error" />
    ) : null}
  </Field.Root>
);

export default Input;
