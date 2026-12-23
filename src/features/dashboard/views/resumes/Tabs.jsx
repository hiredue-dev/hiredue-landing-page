"use client";

// The desktop's tabs (components/ui/Tabs): Root, List, Tab, Indicator and Panel on base-ui. A local copy, since no shared port exists yet.
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import "./Tabs.css";

const Root = ({ className = "", children, ...rest }) => (
  <BaseTabs.Root className={`ui-tabs ${className}`.trim()} {...rest}>
    {children}
  </BaseTabs.Root>
);

const List = ({ className = "", children, ...rest }) => (
  <BaseTabs.List className={`ui-tabs__list ${className}`.trim()} {...rest}>
    {children}
  </BaseTabs.List>
);

const Tab = ({ className = "", children, ...rest }) => (
  <BaseTabs.Tab className={`ui-tabs__tab ${className}`.trim()} {...rest}>
    {children}
  </BaseTabs.Tab>
);

const Indicator = ({ className = "", ...rest }) => (
  <BaseTabs.Indicator renderBeforeHydration className={`ui-tabs__indicator ${className}`.trim()} {...rest} />
);

const Panel = ({ className = "", children, ...rest }) => (
  <BaseTabs.Panel className={`ui-tabs__panel ${className}`.trim()} {...rest}>
    {children}
  </BaseTabs.Panel>
);

const Tabs = { Root, List, Tab, Indicator, Panel };

export default Tabs;
