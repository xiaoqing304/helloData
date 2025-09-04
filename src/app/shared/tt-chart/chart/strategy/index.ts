import {DataSource, PropStrategyCfg, PropsValuesCfg} from "../interface";
import {ChartStrategy} from "./strategy";

export function createStrategy(
  dataSource: DataSource,
  propsValues: PropsValuesCfg,
  colors: { color10: string[]; color20: string[] },
  customCfg?: PropStrategyCfg[]
): ChartStrategy {
  return new ChartStrategy(dataSource, propsValues, colors, customCfg)
}
