import {DashboardInfo} from "../../interface/dashboard";

export type DashboardTransferItem = {
  checked: boolean;
  title: string;
  disabled?: boolean;
  [k: string]: any;
} & DashboardInfo
