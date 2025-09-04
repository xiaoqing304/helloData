export enum ModalType {
  Metric,
  Funnel,
  Dashboard,
  DashboardChart,
  Original
}

export interface ModalInfo {
  mode: Mode;
  on?: {
    [key: string]: (event) => void
  }
  [key: string]: any
}

export interface ModalConfig {
  createNew?: boolean;
  destroyAfterHidden?: boolean;
}

export type Mode = 'New' | 'Edit' | 'Copy'
