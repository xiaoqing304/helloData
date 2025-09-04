import { deepMix, each, filter, get } from '@antv/util';
import {DIRECTION, Facet, View} from '@antv/g2';
import {AxisCfg, Datum, FacetCfg, FacetData, FacetTitle} from "@antv/g2/lib/interface";
import {getFactTitleConfig} from "@antv/g2/lib/util/facet";
import {cartesian} from "../utils";
import {Column} from "../interface";


interface MyFacetData extends FacetData {
  total: number;
  columnData: Column[];
  yCol: Column;
}

interface MyFacetCfg extends FacetCfg<MyFacetData> {
  title: FacetTitle;
  cols: number;
  fieldsValues: {[k: string]: string[]};
  columnData: Column[];
  viewMinHeight: number;
  wrapEl: HTMLElement;
}

export class Tt2YFacet extends Facet<MyFacetCfg, MyFacetData> {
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

    const yCols = columnData.filter(i => i.axis === 'y');

    const colValues = cartesian(fields.map(i => fieldsValues[i]))

    const count = (colValues.length || 1) * 2;
    const cols = 2;
    const rows = 1;
    const rst = [];
    if (viewMinHeight && rows * viewMinHeight > this.view.viewBBox.height) {
      wrapEl.style.height = rows * viewMinHeight + 'px';
      setTimeout(() => {
        // @ts-ignore
        this.view.changeSize(wrapEl.offsetWidth, rows * viewMinHeight)
      })
    }

    yCols.forEach((yCol, columnIndex) => {
      const facet: MyFacetData = {
        yCol,
        type: this.cfg.type,
        data: data,
        region: this.getRegion(rows, cols, columnIndex, 0),
        /** 当前列分面的枚举值。 */
        columnValue: yCol.name,
        /** 当前行分面的枚举值。 */
        rowValue: 'row-0',
        /** 分面列字段。 */
        columnField: yCol.name,
        /** 分面行字段。 */
        rowField: null,
        /** 当前行索引。 */
        columnIndex,
        /** 当前列索引。 */
        rowIndex: 0,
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
    if (
      facet.rowIndex !== facet.rowValuesLength - 1 &&
      facet.columnValuesLength * facet.rowIndex + facet.columnIndex + 1 + facet.columnValuesLength <= facet.total
    ) {
      return {
        ...option,
        label: null,
        title: null,
      };
    }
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
    if (facet.columnIndex !== 0) {
      return {
        ...option,
        title: null,
        label: null,
      };
    }
    return option;
  }

  /**
   * facet title
   */
  private renderTitle() {
    each(this.facets, (facet: MyFacetData) => {
      const { view, yCol } = facet;

      const content = yCol.alias || yCol.name;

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

