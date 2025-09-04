import {ChartControlCfg, ChartTypeControlCfg, ChartTypeControls, ControlType, TypeInfoMap} from "./interface";
import {DataSource} from "../tt-chart/chart/interface";
import {ViewStyle} from "../../interface/base";

export const controlConfig: ChartTypeControlCfg = {
  [ViewStyle.time]: [
    {
      type: 'facet',
      viewTypes: ['facet', 'line', 'bar', 'table']
    },
    {
      type: 'slice',
      viewTypes: ['slice', 'pie', 'bar', 'table']
    },
    'line',
    'bar',
    'table',
    'brush',
    'slider',
    'setting'
  ],
  [ViewStyle.geo_trend]: [
    {
      type: 'facet',
      viewTypes: ['facet', 'line', 'bar', 'table']
    },
    {
      type: 'slice',
      viewTypes: ['slice', 'map', 'pie', 'bar', 'table']
    },
    'line',
    'bar',
    'table',
    'brush',
    'slider'
  ],
  [ViewStyle.distribution]: ['bar', 'pie', 'table'],
  [ViewStyle.bar]: ['bar', 'pie', 'table'],
  [ViewStyle.pie]: ['bar', 'pie', 'table'],
  [ViewStyle.geo]: ['map', 'bar', 'pie', 'table'],
  [ViewStyle.funnel]: ['funnel', 'stair', 'table'],
  [ViewStyle.funnel_trend]:  [
    {
      type: 'facet',
      viewTypes: ['facet', 'line', 'bar', 'table']
    },
    {
      type: 'slice',
      viewTypes: ['slice', 'funnel', 'stair', 'table']
    },
    'line',
    'bar',
    'table',
    'brush',
    'setting'
  ],
  [ViewStyle.samples]: [],
  [ViewStyle.number]: [],
  [ViewStyle.stair]: ['bar', 'pie', 'table'],
  [ViewStyle.table]: [
    {
      type: 'line',
      viewTypes: [
        {
          type: 'facet',
          viewTypes: ['facet', 'line', 'bar', 'table']
        },
        {
          type: 'slice',
          viewTypes: ['slice', 'pie', 'bar', 'table']
        },
        'line', 'bar', 'table', 'brush'
      ]
    },
    {
      type: 'bar',
      viewTypes: [
        {
          type: 'facet',
          viewTypes: ['facet', 'line', 'bar', 'table']
        },
        {
          type: 'slice',
          viewTypes: ['slice', 'pie', 'bar', 'table']
        },
        'line', 'bar', 'table', 'brush'
      ]
    },
    "table"
  ],
  [ViewStyle.retention_matrix]: ['setting'],
  [ViewStyle.retention_tendency]: [
    {
      type: 'facet',
      viewTypes: ['facet', 'line', 'bar', 'table']
    },
    {
      type: 'slice',
      viewTypes: ['slice', 'pie', 'bar', 'table']
    },
    'line',
    'bar',
    'table',
    'brush',
    'setting'
  ],
  [ViewStyle.box]: ['setting']
}

const typeInfo: TypeInfoMap = {
  facet: {
    icon: 'appstore',
    tooltipTitle: '分面',
    cate: 'action'
  },
  slice: {
    icon: 'switcher',
    tooltipTitle: '截面',
    cate: 'action'
  },
  line: {
    icon: 'line-chart',
    tooltipTitle: '线图',
    cate: 'chart'
  },
  bar: {
    icon: 'bar-chart',
    tooltipTitle: '柱状图',
    cate: 'chart'
  },
  pie: {
    icon: 'pie-chart',
    tooltipTitle: '饼图',
    cate: 'chart'
  },
  funnel: {
    icon: 'funnel-plot',
    tooltipTitle: '漏斗图',
    cate: 'chart'
  },
  stair: {
    icon: 'bar-chart',
    tooltipTitle: '阶梯图',
    cate: 'chart'
  },
  table: {
    icon: 'table',
    tooltipTitle: '表格',
    cate: 'chart'
  },
  map: {
    icon: 'global',
    tooltipTitle: '地图',
    cate: 'chart'
  }
}

export class ChartControl {
  type: ControlType | 'root';
  state: {
    [k: string]: any
  } = {};
  childControls: ChartControl[];
  icon: string;
  tooltipTitle: string;
  cate: 'action' | 'chart';

  visibleFn = (dataSource: DataSource, view: ViewStyle) => {
    if (this.type === 'map') {
      return dataSource?.columns
        .filter(i => i.type == 'Dimension' && dataSource.columnValues[i.name].length > 1).length === 1;
    } else {
      return true
    }
  }

  constructor(
    cfg: ChartControlCfg | ControlType,
    public parent?: ChartControl
  ) {
    if (!cfg) {
      console.error('ChartControl 配置不存在')
      return
    }
    if (typeof cfg === 'string') {
      this.type = cfg
    } else {
      this.type = cfg.type;
      if (cfg.visibleFn) {
        this.visibleFn = cfg.visibleFn;
      }
      if (cfg.viewTypes?.length) {
        this.childControls = cfg.viewTypes.map(i => new ChartControl(i, this))
      }
    }
    Object.assign(this, ChartControl.infoMap[this.type])
  }

  static infoMap: TypeInfoMap = typeInfo;

  active() {
    this.state.active = true;
    if (this.cate === 'chart') {
      this.parent?.childControls.forEach(i => {
        if (i !== this && i.cate === 'chart') {
          i.clearActive();
        }
      })
    } else {
      this.childControls?.forEach(i => i.type === this.type && i.active())
    }
  }

  clearActive() {
    this.state.active = false;
    this.childControls?.forEach(i => i.clearActive());
  }

}


export function createChartControl(cfg: ChartTypeControlCfg): ChartTypeControls {
  return Object.keys(cfg).reduce((res, k) => {
    return {...res, [k]: new ChartControl({type: 'root', viewTypes: cfg[k]})}
  }, {})
}
