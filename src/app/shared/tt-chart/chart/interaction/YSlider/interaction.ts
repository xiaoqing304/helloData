import {Interaction} from "@antv/g2";
import {YSliderComponent} from "./component";
import {getNormalPadding} from "../../utils";
import {SliderItemConfig} from "../../../../../interface/base";
import {DataSource} from "../../interface";
import {COMPONENT_TYPE} from "@antv/g2/lib/constant";

export class YSliderInteraction extends Interaction {

  component: YSliderComponent;
  originPadding;
  cfg: SliderItemConfig & {dataSource: DataSource}
  private max: number;
  private min: number;
  private sliderValue: [number, number];

  protected initEvents() {
    if (this.cfg.show) {
      this.initComponent();
    } else {
      this.clearComponent();
    }
  }

  private initComponent() {
    setTimeout(() => {
      const yComp = this.view.getComponents().find(i => i.type === COMPONENT_TYPE.AXIS && i.extra.dim === 'x');
      const axisBox = yComp.component.getBBox();
      const {height} = this.view.viewBBox
      const values = this.view.getYScales()[0].ticks;
      this.min = values[0] ?? 0;
      this.max = values[values.length - 1] ?? 1;
      const col = this.cfg.dataSource.columns.find(i => i.axis === 'y');
      this.component = new YSliderComponent(
        this.view.getCanvas().get('container'),
        {
          height: height - axisBox.height,
          top: 0,
          maxTitle: col.labelFormat(this.max, 'chart'),
          minTitle: col.labelFormat(this.min, 'chart'),
          format: (v) => col.labelFormat((this.max - this.min) * v + this.min, 'chart')
        }
      );
      this.component.updateValue(this.cfg.start, this.cfg.end);
      this.sliderValue = this.component.getValue();
      this.updateView();
      this.component.onChange = (value) => {
        this.sliderValue = value;
        this.updateView();
        this.view.emit('ySliderValueChange', value);
      }
    })
  }

  private updateView() {
    const col = this.cfg.dataSource.columns.find(i => i.axis === 'y');
    const [min, max] = this.sliderValue;

    const minVal = (this.max - this.min) * min + this.min;
    const maxVal = (this.max - this.min) * max + this.min;
    this.view.scale(col.name, {
      nice: true,
      minLimit: minVal,
      maxLimit: maxVal
    })
    this.view.render(true);
  }

  private clearComponent() {
    this.component?.destroy();
  }


  destroy() {
    super.destroy();
    this.component?.destroy()
  }

}




