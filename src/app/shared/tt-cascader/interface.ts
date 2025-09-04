export interface TTOption {
  label: string;
  value: any;
  children?: TTOption[];
  hide?: boolean;
  disabled?: boolean;
  showChildrenEmpty?: boolean;
  disableShowExtRef?: boolean;
}

export interface SearchOption {
  label: string;
  values: TTOption[];
  sortInfo?: string[],
  hide?: boolean;
  disabled?: boolean;
}
