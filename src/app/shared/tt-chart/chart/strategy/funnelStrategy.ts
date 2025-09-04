import {ChartStrategy} from "./strategy";

export class FunnelStrategy extends ChartStrategy {

  protected initColumn() {
    super.initColumn();
    this.dimensions = [...this.xColumns, ...this.dimensions]
      .filter((item, i, arr) => arr.findIndex(ii => ii.name == item.name) === i)
  }
}
