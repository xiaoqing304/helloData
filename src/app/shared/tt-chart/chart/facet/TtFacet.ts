import { deepMix, each, filter, get } from '@antv/util';
import {DIRECTION, Facet, View} from '@antv/g2';
import {AxisCfg, Datum, FacetCfg, FacetData, FacetTitle} from "@antv/g2/lib/interface";
import {getFactTitleConfig} from "@antv/g2/lib/util/facet";
import {cartesian} from "../utils";
import {Column} from "../interface";


interface MyFacetData extends FacetData {
  isTranspose: boolean,
  total: number;
  viewFieldsValue: {[k: string]: any};
  columnData: Column[];
}

interface MyFacetCfg extends FacetCfg<MyFacetData> {
  isTranspose: boolean,
  title: FacetTitle;
  cols: number;
  fieldsValues: {[k: string]: string[]};
  columnData: Column[];
  viewMinHeight: number;
  wrapEl: HTMLElement;
}

export class TtFacet extends Facet<MyFacetCfg, MyFacetData> {
  protected getDefaultCfg() {
    return deepMix({}, super.getDefaultCfg(), {
      type: 'list',
      cols: null, // 默认显示一列
      showTitle: true,
      title: super.getDefaultTitleCfg(),
    });
  }

  constructor(view, cfg) {
    super(view, cfg);
  }

  public render() {
    super.render();
    if (this.cfg.showTitle) {
      this.renderTitle();
    }
  }

  protected afterEachView(view: View, facet: MyFacetData) {
    this.processAxis(view, facet);
  }

  protected beforeEachView(view: View, facet: MyFacetData) {
    // @ts-ignore
    view.viewFieldsValue = facet.viewFieldsValue
  }

  protected generateFacets(data: Datum[]): MyFacetData[] {
    const { fields, fieldsValues, columnData, viewMinHeight, wrapEl} = this.cfg;
    let { cols } = this.cfg;

    if (!fields?.length) {
      throw new Error('No `fields` specified!');
    }

    const colValues = cartesian(fields.map(i => fieldsValues[i]))

    const count = colValues.length;
    cols = cols || count; // 每行有几列数据

    // 总共有几行
    const rows = this.getPageCount(count, cols);
    const rst = [];
    if (viewMinHeight && rows * viewMinHeight > this.view.viewBBox.height) {
      wrapEl.style.height = rows * viewMinHeight + 'px';
      setTimeout(() => {
        // @ts-ignore
        this.view.changeSize(wrapEl.offsetWidth, rows * viewMinHeight)
      })
    }

    colValues.forEach((val, index) => {
      // 当前 index 在那个行列
      const { row, col } = this.getRowCol(index, cols);

      const conditions = val.map((v, i) => ({ field: fields[i], value: v, values: fieldsValues[fields[i]] }));

      const facetData = filter(data, this.getFacetDataFilter(conditions));

      const facet: MyFacetData = {
        type: this.cfg.type,
        isTranspose: this.cfg.isTranspose,
        data: facetData,
        region: this.getRegion(rows, cols, col, row),

        viewFieldsValue: fields.reduce((res, k, i) => ({...res, [k]: val[i]}), {}),
        /** 当前列分面的枚举值。 */
        columnValue: val.join('-'),
        /** 当前行分面的枚举值。 */
        rowValue: val.join('-'),
        /** 分面列字段。 */
        columnField: val.join('-'),
        /** 分面行字段。 */
        rowField: null,
        /** 当前行索引。 */
        columnIndex: col,
        /** 当前列索引。 */
        rowIndex: row,
        /** 当前行字段的枚举值长度。 */
        columnValuesLength: cols,
        /** 当前列字段的枚举值长度。 */
        rowValuesLength: rows,
        total: count,
        columnData
      };

      rst.push(facet);
    });
    return rst;
  }

  /**
   * 设置 x 坐标轴的文本、title 是否显示
   * @param x
   * @param axes
   * @param option
   * @param facet
   */
  protected getXAxisOption(x: string, axes: any, option: AxisCfg, facet: MyFacetData): object {
    // 当是最后一行或者下面没有 view 时文本不显示
    // if (hideXLabel(facet)) {
    //   return {
    //     ...option,
    //     label: null,
    //     title: null,
    //   };
    // }
    return option;
  }

  /**
   * 设置 y 坐标轴的文本、title 是否显示
   * @param y
   * @param axes
   * @param option
   * @param facet
   */
  protected getYAxisOption(y: string, axes: any, option: AxisCfg, facet: MyFacetData): object {
    // if (hideYLabel(facet)) {
    //   return {
    //     ...option,
    //     title: null,
    //     label: null,
    //   };
    // }
    return option;
  }

  /**
   * facet title
   */
  private renderTitle() {
    each(this.facets, (facet: MyFacetData) => {
      const { view, viewFieldsValue, columnData } = facet;

      const content = Object.keys(viewFieldsValue).map(field =>  {
        const labelFormat = columnData.find(i => i.name === field)?.labelFormat
        return labelFormat ? labelFormat(viewFieldsValue[field]) : viewFieldsValue[field]
      }).join(' ')

      const config = deepMix(
        {
          position: ['50%', '0%'] as [string, string],
          offsetY: 10,
          content,
        },
        getFactTitleConfig(DIRECTION.TOP),
        this.cfg.title
      );

      view.annotation().text(config);
    });
  }

  /**
   * 计算分页数
   * @param total
   * @param pageSize
   */
  private getPageCount(total: number, pageSize: number): number {
    return Math.floor((total + pageSize - 1) / pageSize);
  }

  /**
   * 索引值在哪一页
   * @param index
   * @param pageSize
   */
  private getRowCol(index: number, pageSize: number) {
    const row = Math.floor(index / pageSize);
    const col = index % pageSize;

    return { row, col };
  }
}


function hideXLabel(facet: MyFacetData) {
  if (facet.isTranspose) {
    return facet.columnIndex !== 0;
  } else {
    return facet.rowIndex !== facet.rowValuesLength - 1 &&
      facet.columnValuesLength * facet.rowIndex + facet.columnIndex + 1 + facet.columnValuesLength <= facet.total
  }
}

function hideYLabel(facet: MyFacetData) {
  if (facet.isTranspose) {
    return facet.rowIndex !== 0
  } else {
    return facet.columnIndex !== 0
  }
}
