import {TTOption} from "../tt-cascader/interface";
import {TableField} from "../../interface/base";
import {getCateColors, getCategoryColor} from "../utils/color";
import {FieldCategoryInfo, TableInfo} from "../../interface/database";
import {sortByKey} from "../utils/matchSort";

export function createOptions(tableField: TableField[], tableInfo: TableInfo, filter: (filed: TableField) => boolean): TTOption[] {
  const map: { [k: string]: TTOption[] } = {};
  const {category_info = {}} = tableInfo || {};
  tableField.forEach(i => {
    if (!filter(i)) return;
    map[i.category_type] = map[i.category_type] || [];
    map[i.category_type].push({label: i.alias, value: i, hide: i.deleted, children: null})
  });
  const categories = sortByKey(Object.keys(category_info).map<FieldCategoryInfo>(id =>
    ({...category_info[id], id: +id})), "sort").map(i => i.id);
  return categories.map((k, i) => ({
    label: category_info[k]?.name,
    value: {
      isGroup: true,
      color: getFieldCategoryColor(+k, tableInfo),
      alias: category_info[k]?.name,
    },
    disableShowExtRef: true,
    children: map[k] || []
  })).filter(i => i.children.length);
}

export function getGroupType(field: TableField, tableInfo: TableInfo): string | null {
  const {category_info = {}} = tableInfo || {};
  return category_info[field.category_type]?.name || '';
}

export function getFieldCategoryColor(categoryType: number, tableInfo: TableInfo) {
  const {category_info = {}} = tableInfo || {};
  return category_info[categoryType]?.color
    || getCateColors()[Object.keys(category_info).indexOf(categoryType?.toString())]
    || 'rgba(0, 0, 0, .6)';
}


// const rules = [
//   {
//     label: '事件字段',
//     filter(field: TableField) {
//       return field?.category_type === 'event_column';
//     }
//   },
//   {
//     label: '公共字段',
//     filter(field: TableField): boolean {
//       return field?.category_type === 'public_column';
//     }
//   },
//   {
//     label: '业务参数',
//     filter(field: TableField): boolean {
//       return field?.category_type === 'extend_column';
//
//     }
//   },
//   {
//     label: '用户属性',
//     filter(field: TableField): boolean {
//       return field?.category_type === 'lookup_column';
//     }
//   },
//   {
//     label: '常用筛选',
//     filter(field: TableField): boolean {
//       return field?.category_type === 'predefine_filter';
//     }
//   },
//   {
//     label: '个体指标',
//     filter(field: TableField): boolean {
//       return field?.category_type === 'per_actor_metric';
//     }
//   },
//   {
//     label: '漏斗指标',
//     filter(field: TableField): boolean {
//       return field?.category_type === 'funnel_metric';
//     }
//   },
//   {
//     label: 'Measure',
//     notDim: true,
//     filter(field: TableField): boolean {
//       return field?.category_type === 'custom_or_ratio_metric';
//     }
//   },
//   {
//     label: 'Compound',
//     notDim: true,
//     filter(field: TableField): boolean {
//       return field?.category_type === 'composite_metric';
//     }
//   }
// ]
// category_type
// EVENT_COLUMN("", 1),
// PUBLIC_COLUMN("", 2),
// EXTEND_COLUMN("extend_column", 3),
// LOOKUP_COLUMN("lookup_column", 4),
// PER_ACTOR_METRIC("per_actor_metric", 5),
// CUSTOM_OR_RATIO_METRIC("custom_or_ratio_metric", 6),
// FUNNEL_METRIC("funnel_metric", 7),
// COHORT("cohort", 8),
// COMPOSITE_METRIC("composite_metric", 9),
// PREDEFINE_FILTER("predefine_filter", 10),
