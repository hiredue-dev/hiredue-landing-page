"use client";

// The desktop's dialog (components/ui/Dialog): Root, Trigger, Content, Title, Description and Close on base-ui.
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import "./Dialog.css";

const Root = ({ children, ...rest }) => (
  <BaseDialog.Root {...rest}>{children}</BaseDialog.Root>
);

const Trigger = ({ className = "", children, ...rest }) => (
  <BaseDialog.Trigger
    className={`ui-dialog__trigger ${className}`.trim()}
    {...rest}
  >
    {children}
  </BaseDialog.Trigger>
);

const Content = ({
  className = "",
  popupClassName = "",
  backdropClassName = "",
  children,
  ...rest
}) => (
  <BaseDialog.Portal>
    <BaseDialog.Backdrop
      className={`ui-dialog__backdrop ${backdropClassName}`.trim()}
    />
    <BaseDialog.Popup
      className={`ui-dialog__popup ${popupClassName} ${className}`.trim()}
      {...rest}
    >
      {children}
    </BaseDialog.Popup>
  </BaseDialog.Portal>
);

const Title = ({ className = "", children, ...rest }) => (
  <BaseDialog.Title
    className={`ui-dialog__title ${className}`.trim()}
    {...rest}
  >
    {children}
  </BaseDialog.Title>
);

const Description = ({ className = "", children, ...rest }) => (
  <BaseDialog.Description
    className={`ui-dialog__description ${className}`.trim()}
    {...rest}
  >
    {children}
  </BaseDialog.Description>
);

const Close = BaseDialog.Close;

const Dialog = {
  Root,
  Trigger,
  Content,
  Title,
  Description,
  Close,
};

export default Dialog;
