// Purpose: Public barrel exports for @seeboard/ui components and types.
import { tokenPackageName } from "@seeboard/tokens";

export const uiTokenDependency = tokenPackageName;

export {
  AppShell,
  type AppShellLabels,
  type AppShellLinkRenderProps,
  type AppShellNavItem,
  type AppShellProps,
} from "./components/app-shell.js";
export { Badge, type BadgeProps, type BadgeTone } from "./components/badge.js";
export {
  Button,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from "./components/button.js";
export {
  DataTable,
  type DataTableColumn,
  type DataTableLabels,
  type DataTablePagination,
  type DataTableProps,
  type SortDirection,
} from "./components/data-table.js";
export { KpiCard, type KpiCardProps, type KpiDelta } from "./components/kpi-card.js";
export { Modal, type ModalProps } from "./components/modal.js";
export { ChartCard, type ChartCardProps } from "./components/chart-card.js";
export {
  DemoAccountsDropdown,
  type DemoAccountItem,
  type DemoAccountsDropdownProps,
} from "./components/demo-accounts-dropdown.js";
export { WordmarkHeader, type WordmarkHeaderProps } from "./components/wordmark-header.js";
export {
  SwipeTabs,
  type SwipeTabItem,
  type SwipeTabsProps,
} from "./components/swipe-tabs.js";
