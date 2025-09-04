import {
  AggregatorParam,
  ChartQuery,
  DistributionAnalysisParam,
  DrillState,
  EventAnalysisField,
  EventAnalysisFieldFunc,
  EventAnalysisFieldFuncName,
  EventAnalysisParam,
  EventAnalysisQueryFormData,
  FunnelAnalysisParam,
  PathAnalysisParam,
  RetainAnalysisParam,
  DetailQueryParam,
  TableFieldParam,
  IntervalAnalysisParam
} from "../../interface/query";
import {Filter, FilterGroup, FilterType, Func, TableField, ViewStyle} from "../../interface/base";
import {TableInfo} from "../../interface/database";
import {getAbsoluteMoment} from "../../shared/time-override-picker/common";
import {fixEmptyFilterGroup, fixFilterData, timeOverrideToTimeField} from "../../shared/utils/unit";
import {CommonService} from "../../core/services/common.service";
import {forkJoin, Observable, of} from "rxjs";
import {catchError, map, tap} from "rxjs/operators";

let i = 0;

export class QueryBuilder {
  actorList: Array<TableField>;
  actorKey: TableField;
  timeKey: TableField;
  private dimValueInfo: {[columnId: string]: { value: string, desc: string }[]} = {}

  constructor(
    private commonService: CommonService,
    private tableInfo: TableInfo,
    private tableFields: TableField[],
  ) {
    this.actorList = tableFields.filter(i => i.actor_key)
    this.actorKey = tableFields.find(i => i.actor_key)
    this.timeKey = tableFields.find(i => i.time_key)
  }

  static toViewStyle(view: EventAnalysisParam["view"]) {
    const o = {
      line: ViewStyle.time,
      bar: ViewStyle.bar,
      pie: ViewStyle.pie,
      stair: ViewStyle.stair,
      table: ViewStyle.table,
      number: ViewStyle.number,
      funnel: ViewStyle.funnel,
      funnel_trend: ViewStyle.funnel_trend,
      retention_tendency: ViewStyle.retention_tendency,
      retention_matrix: ViewStyle.retention_matrix,
      distribution: ViewStyle.distribution,
      samples:ViewStyle.samples,
      box: ViewStyle.box,
      path:ViewStyle.path
    }
    return o[view] || ViewStyle.time
  }

  private fromFunnel(form: EventAnalysisParam) {
    return [ViewStyle.funnel_trend, ViewStyle.funnel].includes(QueryBuilder.toViewStyle(form.view))
  }

  private fromDistribution(form: EventAnalysisParam) {
    return form.source === 'distribution'
  }


  createParams(form: EventAnalysisParam, noCache?: boolean,timezone?:string): Observable<ChartQuery> {
    const dims = form.dimension;
    if (!dims?.length) {
      return of(this.createParam(form, noCache,timezone))
    }
    return this.getDimValues(dims).pipe(map(() => this.createParam(form, noCache,timezone)))
  }

  private createParam(form: EventAnalysisParam, noCache?: boolean,timezone?:string) {
    if (this.fromFunnel(form)) {
      return this.createFunnelParams(form as FunnelAnalysisParam, noCache,timezone);
    } else if (this.fromDistribution(form)) {
      return this.createDistributionParams(form as DistributionAnalysisParam, noCache,timezone)
    } else if(form.source === "retain") {
      return this.createRetainParams(form as RetainAnalysisParam,  noCache,timezone);
    }else if(form.source === "samples") {
      return this.createDetailParams(form as DetailQueryParam,  noCache,timezone);
    } else if (form.source === 'path') {
      return this.createPathParam(form as PathAnalysisParam, noCache,timezone)
    }else if (form.source === 'interval'){
      return this.createIntervalParams(form as IntervalAnalysisParam, noCache,timezone)
    }

    return this.createEventParam(form, noCache,timezone);
  }

  private getDimValues(dims: EventAnalysisParam['dimension']) {
    return forkJoin(dims.map(i => this.commonService.getFieldValueCache(this.tableInfo.id, i.field.id).pipe(tap(v => i))))
      .pipe(tap(list => {
        list.forEach((item, i) => {
          this.dimValueInfo[dims[i].field.id] = item;
        })
      }), catchError(e => of([])))
  }

  setShareDetail(query: ChartQuery, param: EventAnalysisParam, projectId: number): void {
    const shareQuery = {...query} as EventAnalysisQueryFormData;
    shareQuery.EAP = {...param, time: {start: query.drill_state.start.time, end: query.drill_state.end.time}};
    shareQuery.projectId = projectId;
    query.share_detail = JSON.stringify(shareQuery);
  }

  createRetainGroupBy(form) {
    const groupBy: TableFieldParam[] = [];

    // if(form.dimension.length > 0) {
    //   form.dimension.forEach(item => {
    //     groupBy.push(item.field)
    //   })
    // }
    groupBy.push(createFieldParam(this.tableFields.find(i => i.time_key)))
    return groupBy
  }

  //  留存参数
  private createRetainParams(form: RetainAnalysisParam, noCache?: boolean,timezone?:string): ChartQuery {
    if (form.resolution >= 3600 * 1000 * 24) {
      form.time.startOf = 'day'
      form.time.endOf = 'day'
    }
    // const {start, end} = getAbsoluteMoment(form.time)
    const actor = this.getActorKey(form);
    // const infoList = form.events.map(i => this.createAggregatorInfo(i, currentCrowd))
    // const tempMetrics = infoList.map((item) => item.metric).filter(i => i);
    // const showR = showResolution(form);
    const cumulative = form.custom?.cumulative

    const drillState: DrillState = {
      cache: !noCache,
      sample: false,
      group_by:  this.createRetainGroupBy(form),
      time_compare: null,
      show_time_compare: false,
      show_group_by: true, // ???
      accumulate_by_granularity: cumulative,
      granularity: cumulative ? 3600 * 1000 : 'auto',
      retention_param: {
        end_action_offset: form.view === 'retention_tendency' ? form.end_action_offset : 0,
        end_action_time_window: form.end_action_time_window,
      },
      filter_type: 'basic',
      follow_up_action_filter: form.compareType === 'behavior',
      time_window: form.view === 'retention_tendency' ? form.retainTime.time : form.retainValue === 'day' ? 86400000 : 86400000 * 7, //日留存
      // time_window: form.view !== 'retention_matrix' ? form.retainTime && form.retainTime.time ? form.retainTime.time : ,
      filter_group: this.createRetainFilterGroups(form),
      ...timeOverrideToTimeField(form.time,timezone),
      aggregators: [{aggregator_title: actor.alias, dim: createFieldParam(actor), func: Func.Unique}],
      display_param: {combine_after_top: form.custom.topN ?? 10},
      relative_time: form.time.start_time_window ? false : true
    };
    if (showTimeCompare(form) && form.custom.showTimeCompare) {
      drillState.time_compare = form.custom.timeCompare;
    }
    const query: ChartQuery = {
      view: form.view,
      table: this.tableInfo.id,
      drill_state: drillState,
      source_page: 'retention',
      dashboard_filter: false,
      // temporary_metrics: tempMetrics
    };

    return query
  }

  private createEventParam(form: EventAnalysisParam, noCache?: boolean,timezone?:string): ChartQuery {
    if (form.resolution >= 3600 * 1000 * 24) {
      form.time.startOf = 'day'
      form.time.endOf = 'day'
    }
    const currentCrowd = this.getActorKey(form);
    const infoList = form.events.map(i => this.createAggregatorInfo(i, currentCrowd))
    const tempMetrics = infoList.map((item) => item.metric).filter(i => i);
    const showR = showResolution(form)
    const cumulative = form.custom?.cumulative
    const {start, end} = timeOverrideToTimeField(form.time,timezone)
    const drillState: DrillState = {
      cache: !noCache,
      sample: false,
      group_by: this.createGroupBy(form),
      granularity: showR ? form.resolution >= 3600 * 1000 * 24 * 30 ? 'month' : form.resolution : 'auto',
      time_window: showR ? form.resolution >= 3600 * 1000 * 24 * 30 ? 'month' :(cumulative ? end.time - start.time : form.resolution) : 'off',
      accumulate_by_granularity: showR && cumulative,
      filter_group: this.createFilterGroups(form),
      start, end,
      aggregators: infoList.map(i => i.aggregator),
      display_param: {combine_after_top:form.view === 'table' ? 100000 : form.custom.topN ?? 10}
    };
    if (showTimeCompare(form) && form.custom.showTimeCompare) {
      drillState.time_compare = form.custom.timeCompare;
    }
    const query: ChartQuery = {
      view: showR ? ViewStyle.time : QueryBuilder.toViewStyle(form.view),
      realView: QueryBuilder.toViewStyle(form.view),
      table: this.tableInfo.id,
      drill_state: drillState,
      temporary_metrics: tempMetrics
    };
    return query
  }


  private createFunnelParams(form: FunnelAnalysisParam, noCache?: boolean,timezone?:string): ChartQuery {
    if (form.funnelTime.time >= 3600 * 1000 * 24) {
      form.time.startOf = 'day'
      form.time.endOf = 'day'
    }
    const {start, end} = getAbsoluteMoment(form.time)
    const actorKey = this.getActorKey(form);
    const drillState: DrillState = {
      cache: !noCache,
      sample: false,
      group_by: [createFieldParam(this.tableFields.find(i => i.time_key))],
      granularity: form.view === ViewStyle.funnel_trend ? form.funnelTime.time : 'auto',
      time_window: form.view === ViewStyle.funnel_trend ? form.funnelTime.time : (end.valueOf() - start.valueOf()),
      filter_group: this.createFunnelFilterGroups(form, actorKey),
      ...timeOverrideToTimeField(form.time,timezone),
      aggregators: [{aggregator_title: actorKey.alias, dim: createFieldParam(actorKey), func: Func.Unique}],
      display_param: {combine_after_top: form.custom.topN ?? 10},
      funnel_param: {
        detail: {
          actor: createFieldParam(actorKey),
          funnel_filter: fixEmptyFilterGroup([form.filters])[0]?.filter,
          steps: form.steps.map(filter => {
            return {
              step_title: filter.child_filters[0].dim.alias,
              filter
            }
          }),
          table: {id: this.tableInfo.id},
          time_window: {...form.funnelTime, desc: JSON.stringify(form.funnelTime.desc)}
        },
      }
    };
    return {
      view: QueryBuilder.toViewStyle(form.view),
      table: this.tableInfo.id,
      drill_state: drillState,
    };
  }

  private createDistributionParams(form: DistributionAnalysisParam, noCache?: boolean,timezone?:string): ChartQuery {
    const actorKey = this.getActorKey(form);
    const field = form.groupBy.dim;
    const basicFilter = fixEmptyFilterGroup([form.filters])[0];
    const groupFilters = this.createFunnelFilterGroups(form, actorKey);
    const filter_group = groupFilters.length ? groupFilters.map(i => QueryBuilder.mergeFilterGroup(i, basicFilter)) : [basicFilter];
    const drillState: DrillState = {
      cache: !noCache,
      sample: false,
      group_by: [],
      granularity: form.view === ViewStyle.distribution ? 'off' : 'auto',
      time_window: form.view === ViewStyle.distribution ? 'off' : 'auto',
      filter_group,
      ...timeOverrideToTimeField(form.time,timezone),
      aggregators: [],
      time_key: this.timeKey,
      display_param: {combine_after_top: form.custom.topN ?? 10},
    };
    switch (form.view) {
      case ViewStyle.distribution:
        drillState.group_by.push(createFieldParam(field))
        drillState.aggregators.push({
          ...form.aggregator,
          aggregator_title: field.alias + '分布',
          dim: form.aggregator.func !== Func.Count ? createFieldParam(actorKey) : null,
          func: form.aggregator.func
        });
        drillState.distribute_param = {
          min: form.stepMin,
          max: form.stepMax,
          step: form.stepSize,
          step_count: !form.stepSize && typeof form.stepSection === "number" ? form.stepSection : null,
          step_interval: Array.isArray(form.stepSection) ? form.stepSection : null,
          distribution_by: {...form.aggregator}
        }
        break;
      case ViewStyle.box:
        drillState.box_setting = {
          dim: field,
          min: form.min,
          max: form.max,
          low: form.low,
          high: form.high,
          center: form.middle,
          avg: form.avg
        }
        break;
      case ViewStyle.time:
        drillState.aggregators.push({
          aggregator_title: field.alias + '页面',
          dim: createFieldParam(field),
          func: Func.Percentile,
          percent_num: form.percentNum
        });
        drillState.group_by.push(createFieldParam(this.timeKey))
        break;
    }
    return {
      view: QueryBuilder.toViewStyle(form.view),
      table: this.tableInfo.id,
      drill_state: drillState,
    };
  }

  private createIntervalParams(form: IntervalAnalysisParam, noCache?: boolean,timezone?:string): ChartQuery {
    const actorKey = this.getActorKey(form);
    const basicFilter = fixEmptyFilterGroup([form.filters])[0];
    const groupFilters = this.createFunnelFilterGroups(form, actorKey);
    const filter_group = groupFilters.length ? groupFilters.map(i => QueryBuilder.mergeFilterGroup(i, basicFilter)) : [basicFilter];
    const step = [form.startEvent[0],form.endEvent[0]]
    const drillState: DrillState = {
      cache: !noCache,
      sample: false,
      group_by: [],
      granularity:  86400000,
      time_window:  86400000,
      filter_group,
      ...timeOverrideToTimeField(form.time,timezone),
      aggregators: [{aggregator_title: actorKey.alias, 
        dim: {
          type: "time_between_steps",
          identifier: 0,
          alias: ""
        }, func: Func.Unique},],
      time_key: this.timeKey,
      display_param: {combine_after_top: form.custom.topN ?? 10},
      funnel_param: {
        detail: {
          actor: createFieldParam(actorKey),
          funnel_filter: fixEmptyFilterGroup([form.filters])[0]?.filter,
          steps: step.map(filter => {
            return {
              step_title: filter.child_filters[0].dim.alias,
              filter
            }
          }),
          table: {id: this.tableInfo.id},
          time_window: {time:86400000, desc: "[\"Days\",1]"}
        },
      }
    };
    drillState.box_setting = {
      dim:{
        type: "time_between_steps",
        identifier: 0,
        alias: ""
      },
      min: form.min,
      max: form.max,
      low: form.low,
      high: form.high,
      center: form.middle,
      avg: form.avg
    }
    return {
      view: ViewStyle.box,
      table: this.tableInfo.id,
      drill_state: drillState,
    };
  }

  private createDetailParams(form: DetailQueryParam, noCache?: boolean,timezone?:string): ChartQuery {
    const {user_limit,global_limit,sort_by,sort_direction,samples} = form
    if (form.funnelTime.time >= 3600 * 1000 * 24) {
      form.time.startOf = 'day'
      form.time.endOf = 'day'
    }
    let group_by = samples

    const actorKey = this.getActorKey(form);
    const drillState: DrillState = {
      actor_key:actorKey,
      cache: !noCache,
      sample: true,
      group_by,
      granularity: 'auto',
      time_window: 'auto',
      filter_group: this.createFilterGroups(form),
      filter_type:'basic',
      ...timeOverrideToTimeField(form.time,timezone),
      aggregators: [],
      table_info:{},
      basic_group:{filter:{child_filters:[],operator:'and',type:'logical'},name:'basic_group'},
      display_param: {combine_after_top: form.custom.topN ?? 10},
      samples_param:{
        user_limit,
        global_limit,
        sort_by,
        sort_direction
      },
      show_group_by:true,
      show_time_compare:false,
      time_compare:null,
      accumulate_by_granularity: false,
      relative_time:false,
    };
    return {
      view: QueryBuilder.toViewStyle(form.view),
      table: this.tableInfo.id,
      drill_state: drillState,
    };
  }
  private createPathParam(form: PathAnalysisParam, noCache?: boolean,timezone?:string): ChartQuery {
    form.time.startOf = 'day'
    form.time.endOf = 'day'
    const actor = this.getActorKey(form);
    const {start, end} = timeOverrideToTimeField(form.time,timezone)
    const drillState: DrillState = {
      accumulate_by_granularity:false,
      cache: !noCache,
      sample: false,
      basic_group:{filter:{child_filters:[],operator:'and',type:'logical'},name:'basic_group'},
      group_by: form.group_by,
      granularity: 'auto',
      time_window: 'off',
      filter_group: this.createFilterGroups(form),
      filter_type:'basic',
      start, end,
      path_param: {
        ...this.backOrForwardStep(form),
        merge_same_events: form.mergeSame,
        show_top_num: form.limit,
        show_top_path: form.top,
        time_window: form.timeWindow,
        target_event: {
          type: 'common_filter',
          actor_column: actor.id,
          filter: fixFilterData({
            type: FilterType.Logical,
            operator: "and",
            child_filters: [
              createFilter(form.events[0].field),
              form.events[0].filter,
              {
                type: FilterType.Compare,
                dim: createFieldParam(this.actorList.find(x => x.id === form.crowds[0]?.field.actor_id) || this.actorKey),
                operator: "in_crowd",
                values: [form.crowds[0]?.field.id]
              }
            ]
          } as Filter)
        }
      },
      show_group_by:true,
      show_time_compare:false,
      relative_time:false,
      aggregators: [{aggregator_title: actor.alias, dim: createFieldParam(actor), func: Func.Unique}],
      display_param: {combine_after_top: form.custom.topN ?? 10}
    };
    if (showTimeCompare(form) && form.custom.showTimeCompare) {
      drillState.time_compare = form.custom.timeCompare;
    }
    const query: ChartQuery = {
      view: ViewStyle.path,
      table: this.tableInfo.id,
      drill_state: drillState,
    };
    return query
  }

  private backOrForwardStep(form: PathAnalysisParam){
    const direct = form.direct
    if (direct === 'forward') {
      return {
        following_events: 0,
        preceding_events: form.forward
      }
    } else {
      return {
        following_events: form.backward,
        preceding_events: 0
      }
    }
  }


  private getActorKey(form: EventAnalysisParam) {
    let currentCrowd: TableField;
    let currentCrowdActorId = null;
    if (form.crowds.length > 0) {
      currentCrowdActorId = form.crowds[0].field.actor_id;
      currentCrowd = this.actorList.find(x => x.id === currentCrowdActorId)
    }
    return currentCrowd || this.actorKey;
  }
  private createRetainFilterGroups(form: RetainAnalysisParam) {
    const isBeh = form.compareType === 'behavior';
    const res: FilterGroup[] = [
      {
        name: 'start',
        disClear: true,
        filter: {
          type: 'logical',
          operator: 'and',
          child_filters: isBeh ? [] : form.startEvent
        }
      },
      {
        name: 'end',
        disClear: true,
        filter: {
          type: 'logical',
          operator: 'and',
          child_filters: isBeh ? [] : form.endEvent
        }
      }
    ];
    const actor = this.getActorKey(form)

    if (form.compareType === 'crowd') {
      form.crowds.forEach((item, idx) => {
        res.push({
          name: item.field.alias,
          filter: {
            type: FilterType.Compare,
            operator: 'in_crowd',
            dim: actor,
            values: [item.field.id]
          }
        } as FilterGroup)
      })
    } else if(form.compareType === 'dim' && form.dimension.length > 0) {
      const dim = form.dimension[0].field;
      const tempDim = [];
      if(form.dimensionValues.length > 0) {
        tempDim.push({
          name: '全部',
          disClear: true,
          filter: {
            type: FilterType.Logical,
            operator: 'and',
            child_filters: []
          }
        } as FilterGroup)
        form.dimensionValues.forEach(v => {
          tempDim.push({
            name: this.dimValueInfo[dim.id]?.find(i => i.value === v)?.desc || v,
            filter: {
              type: 'compare',
              values: [v],
              operator: 'eq',
              dim: createFieldParam(dim)
            }
          })
        })
      }
      res.push(...tempDim)
    } else if(form.compareType === "behavior" &&  form.compareEvent.length > 0) {
      form.compareEvent.forEach((v, idx) => {
        const tempValue = {
          name: `${idx + 1}.${v.child_filters[0].dim.alias}`,
          filter: v
        }
        res.push(tempValue)
      })
    }

    if (form.compareType !== 'crowd' && form.crowds[0]?.field) {
      return res.map(i => {
        return i.name === 'start' ? QueryBuilder.mergeFilterGroup(i, {
          name: form.crowds[0].field.alias,
          filter: {
            type: FilterType.Compare,
            operator: 'in_crowd',
            dim: actor,
            values: [form.crowds[0].field.id]
          }
        } as FilterGroup) : i;
      })
    } else {
      return res
    }
  }

  private createFunnelFilterGroups(form: FunnelAnalysisParam | DistributionAnalysisParam | DetailQueryParam, actorKey: TableField) {
    if (!form.crowds.length && !form.dimension[0]?.field) {
      return []
    }
    if (form.compareType === 'crowd') {
      return this.createFilterGroups(form);
    } else {
      const dim = form.dimension[0]?.field;
      const all = createFilterGroup();
      all.name = '全部';
      all.disClear = true;
      const dimVals = form.dimensionValues.map(v => {
        const item = createFilterGroup({
          dim: createFieldParam(dim),
          type: FilterType.Compare,
          operator: 'eq',
          values: [v]
        })
        item.name = this.dimValueInfo[dim.id]?.find(ii => ii.value === v)?.desc || v;
        return item
      });
      const groups = [all, ...dimVals];
      if (form.crowds[0]?.field) {
        return groups.map(i => QueryBuilder.mergeFilterGroup(i, createFilterGroup({
          dim: actorKey,
          type: FilterType.Compare,
          operator: 'in_crowd',
          values: [form.crowds[0].field.id]
        })))
      }
      return groups;
    }
  }

  private createFilterGroups(form: EventAnalysisParam): FilterGroup[] {
    const {crowds, filters} = form;
    const groups: FilterGroup[] = [];
    if (crowds?.length) {
      crowds.forEach(fields => {
        const crowdFilterG = createFilterGroup({
          type: FilterType.Compare,
          dim: createFieldParam(this.actorList.find(x => x.id === fields.field.actor_id) || this.actorKey),
          operator: "in_crowd",
          values: [fields.field.id]
        })

        crowdFilterG.name = fields.field.alias;
        groups.push(QueryBuilder.mergeFilterGroup(crowdFilterG, filters))
      })
    } else {
      groups.push(filters)
    }
    return groups;
  }

  private createGroupBy(form: EventAnalysisParam) {
    const groupBy: TableFieldParam[] = [];
    const timeKey = createFieldParam(this.timeKey);
    if (showResolution(form)) {
      groupBy.push(timeKey)
    }
    groupBy.push(...form.dimension.map(i => createFieldParam(i.field)))
    return groupBy
  }

  private createAggregatorInfo(fieldInfo: EventAnalysisField, currentCrowd: TableField): {
    aggregator: AggregatorParam,
    metric?: any
  } {
    if (fieldInfo.field.field_type !== 'predefine_filter') {
      return {
        aggregator: {
          "func": null,
          "dim": createFieldParam(fieldInfo.field),
          "aggregator_title": fieldInfo.field.alias,
          "percent_num": null
        },
      }
    }
    const metric = this.createTemporaryCustomMetric(fieldInfo, currentCrowd);
    return {
      aggregator: {
        "func": null,
        "dim": {
          "type": "temporary_custom_metric",
          "alias": "",
          "identifier": metric.id
        },
        "aggregator_title": fieldInfo.field?.alias + EventAnalysisFieldFuncName[fieldInfo.func],
        "percent_num": null
      },
      metric
    }
  }

  private createTemporaryCustomMetric(value: EventAnalysisField, currentCrowd: TableField) {
    const {func, field, filter} = value
    const type = func === EventAnalysisFieldFunc.人均 ? 'ratio_metric' : 'custom_metric';
    const filterParam = createFilterGroup(createFilter(field)).filter;
    if (filter) {
      const fixed = fixFilterData(filter)
      fixed && filterParam.child_filters.push(fixed);
    }
    return {
      "metric_type": type,
      "name": field.alias,
      "table": {
        "id": this.tableInfo.id,
        "name": this.tableInfo.table_name,
        "alias": this.tableInfo.alias,
        "type": this.tableInfo.type
      },
      "aggregator": {
        "func": func === EventAnalysisFieldFunc.人 ? Func.Unique : Func.Count,
        "dim": func === EventAnalysisFieldFunc.人 ? createFieldParam(currentCrowd) : {},
        "aggregator_title": field.alias + EventAnalysisFieldFuncName[func]
      },
      "filter": filterParam,
      "description": null,
      "time_override": null,
      "actor": null,
      "time_offset": null,
      "has_fraction": false,
      "denominator_aggregator": func === EventAnalysisFieldFunc.人均 ? {
        "func": Func.Unique,
        "dim": createFieldParam(currentCrowd),
        "aggregator_title": "Count Unique"
      } : null,
      "denominator_filter": func === EventAnalysisFieldFunc.人均 ? createFilterGroup(createFilter(field)).filter : null,
      "id": i++
    };
  }

  static mergeFilterGroup(source: FilterGroup, other: FilterGroup): FilterGroup {
    if (!other) {
      return source;
    }
    const otherChildren = fixFilterData(other?.filter)?.child_filters || [];
    const merged: Filter = {
      type: FilterType.Logical,
      operator: 'and',
      child_filters: [
        source.filter,
        {...other.filter, child_filters: otherChildren}
      ]
    }
    return {
      ...source,
      filter: merged
    };
  }
}

function createFilterGroup(...filters: Filter[]): FilterGroup  {
  return {
    name: '',
    filter: {
      type: 'logical',
      operator: "and",
      child_filters: filters
    }
  }
}

function createFilter(field: TableField): Filter {
  return {
    "dim": createFieldParam(field),
    "type": "predefine",
    "operator": "eq"
  }
}

function createFieldParam(field: TableField) {
  return {
    identifier: field.id,
    type: field.field_type || field.type,
    alias: field.alias,
  }
}

export function showTimeCompare(param: EventAnalysisParam) {
  if (param.source === 'event' || !param.source) {
    const {view, events, crowds, custom} = param;
    return ['line', 'bar', 'number'].includes(view) && events?.length === 1 && crowds?.length <= 1
  } else if (param.source === 'retain') {
    return param.view === ViewStyle.retention_tendency
  }
}

export function showOpenResolution(param: EventAnalysisParam) {
  const {view, events, crowds, custom} = param;
  return ['bar', 'table'].includes(view)

}

export function showResolution(param: EventAnalysisParam) {
  const {view, custom} = param;
  return view === 'line' || ['bar', 'table'].includes(view) && !!custom.showResolution
}

