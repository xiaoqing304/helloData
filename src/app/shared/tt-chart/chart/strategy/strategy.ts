import {
  ChannelFields,
  ChannelStrategy,
  Column,
  DataSource,
  FieldValuePropMap,
  PropStrategyCfg,
  PropsValuesCfg
} from "../interface";
import {columnsInit, createChannelStrategy, createFieldPropValueMap, useColor20} from "./common";

export class ChartStrategy {
  xColumns: Column[] = [];
  yColumns: Column[] = [];
  dimensions: Column[] = [];
  channel: ChannelFields;
  channelStrategy:ChannelStrategy;
  private map: FieldValuePropMap
  constructor(
    private dataSource: DataSource,
    private propsValues: PropsValuesCfg,
    private colors: { color10: string[]; color20: string[] },
    private customCfg?: PropStrategyCfg[]
  ) {
    this.init()
  }

  private init() {
    this.initColumn()
    this.initChannelFields();
    this.map = createFieldPropValueMap(this.dataSource, this.channel, this.propsValues, this.customCfg);
    this.channelStrategy = createChannelStrategy(this.channel, this.map, this.propsValues)
  }

  protected initColumn() {
    const {xColumns, yColumns, dimensions} = columnsInit(this.dataSource);
    this.xColumns = xColumns;
    this.yColumns = yColumns;
    this.dimensions = dimensions;
  }

  private initChannelFields() {
    const channelFields: ChannelFields = this.channel = {};
    const channelKeys = Object.keys(this.propsValues);
    let p = 0;
    this.dimensions.forEach(i => {
      const channel = i.channel || channelKeys[p % channelKeys.length];
      p = channelKeys.indexOf(channel) + 1;
      // if (this.dataSource.columnValues[i.name].length <= 1) {
      //   return;
      // }
      if (!channelFields[channel]) {
        channelFields[channel] = []
      }
      if (!channelFields[channel].includes(i.name)) {
        channelFields[channel].push(i.name)
      }
    });
    this.fixColorValues();
    this.fixDoubleYAxis();
    this.setDefaultChannel();
    this.fixColorWhen2Series();
  }

  private fixColorValues() {
    // 系列超过20时 使用Color20配置
    if (useColor20(this.dataSource, this.channel)) {
      this.propsValues = {...this.propsValues, color: this.colors.color20}
    } else {
      this.propsValues = {...this.propsValues, color: this.colors.color10}
    }
  }

  private fixDoubleYAxis() {
    // 两条Y轴时 使用虚拟列yAxis作为Shape;
    if (this.yColumns.length > 1) {
      // if (this.channel.shape) {
      //   this.channel.color = (this.channel.color || []).concat(this.channel.shape)
      // }
      this.channel.shape = ['yAxis'];
    }
  }

  private setDefaultChannel() {
    // 默认使用预定义的Shape
    if (!Object.keys(this.channel).length && this.dimensions.length) {
      this.channel.shape = [this.dimensions[0].name]
    }
  }

  private fixColorWhen2Series() {
    // 只有两个系列时 使Shape和color都不一致 加大辨识度；
    if (!this.channel.color && this.channel.shape) {
      this.channel.color = this.channel.shape;
      this.channel.shape = [];
    }
  }
}
