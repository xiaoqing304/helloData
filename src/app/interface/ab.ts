export enum ExperimentCate {
  MyRunning = 'my_running',
  MyClosed = 'my_closed',
  Others = 'other'
}

export interface Experiment {
  update_time: number;
  name: string;
  category_type: ExperimentCate;
  id: number;
  status: string;
}

export interface ABInfo {
  description: string;
  value: string;
}
