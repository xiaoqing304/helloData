import {Interaction, View} from "@antv/g2";
import {clearHighlight} from "@antv/g2/lib/interaction/action/element/highlight-util";
import Context from "@antv/g2/lib/interaction/context";
import {STATUS_UNACTIVE} from "@antv/g2/lib/interaction/action/element/highlight";
import {CUSTOM_EVENT_KEY, LegendCustomEvent} from "../interface";
import {IList} from "@antv/g2/lib/dependents";

export class CustomLegendFilter extends Interaction {

  ctx: Context;
  protected initEvents() {
    const view = this.view;
    this.ctx = new Context(this.view);
    view.on('legend:click', this.onClick)
  }

  onClick = ev => {
    const customEvent = ev[CUSTOM_EVENT_KEY] as LegendCustomEvent
    if (ev?.hasOwnProperty(CUSTOM_EVENT_KEY)) {
      switch (customEvent) {
        case LegendCustomEvent.All:
          this.filterAll();
          break;
        case LegendCustomEvent.Reverse:
          this.filterReverse();
          break;
        default:
      }
      return;
    }
    const target = ev.target;
    const delegateObject = target.get('delegateObject');
    if (!delegateObject.item) {
      return
    }
    this.ctx.event = ev;
    this.filter(delegateObject.item, ev.event.metaKey || ev.event.ctrlKey)
    this.ctx.event = null;
  }

  private filterReverse() {
    const lComp = this.getLegendComponent();
    const items = lComp.getItems();
    items.forEach(i => {
      if (lComp.hasState(i, STATUS_UNACTIVE)) {
        lComp.setItemState(i, STATUS_UNACTIVE, false)
      } else {
        lComp.setItemState(i, STATUS_UNACTIVE, true)
      }
    })
    this.filterData();
  }

  private filterAll() {
    const lComp = this.getLegendComponent();
    lComp.clearItemsState(STATUS_UNACTIVE);
    this.filterViewData(this.view, [])
    this.view.views.forEach(v => this.filterViewData(v, []))
    this.view.render(true);
  }

  private getLegendComponent() {
    const legend = this.view.getComponents().find(i => i.type === 'legend');
    const legendComponent = legend.component as any;
    return legendComponent as IList;
  }

  filter(item, ctrlSelect: boolean) {
    this.setLegendStatus(item, ctrlSelect);
    clearHighlight(this.view);
    this.filterData();
  }

  private setLegendStatus(item, ctrlSelect) {
    const legendComponent = this.getLegendComponent();
    const items = legendComponent.getItems();
    if (ctrlSelect) {
      const others = items.filter(i => i !== item);
      if (others.every(i => legendComponent.hasState(i, STATUS_UNACTIVE))) {
        others.forEach(i => legendComponent.setItemState(i, STATUS_UNACTIVE, false))
      } else {
        others.forEach(i => legendComponent.setItemState(i, STATUS_UNACTIVE, true))
      }
      legendComponent.setItemState(item, STATUS_UNACTIVE, false)
    } else {
      if (legendComponent.hasState(item, STATUS_UNACTIVE)) {
        legendComponent.setItemState(item, STATUS_UNACTIVE, false)
      } else {
        legendComponent.setItemState(item, STATUS_UNACTIVE, true)
      }
    }
  }

  private filterData() {
    const legendComponent = this.getLegendComponent();
    const items = legendComponent.getItems()
    const hideConditions: {fields, values}[] = []
    items.forEach(i => {
      if (legendComponent.hasState(i, STATUS_UNACTIVE)) {
        hideConditions.push(i.value)
      }
    })
    this.filterViewData(this.view, hideConditions)
    this.view.views.forEach(v => this.filterViewData(v, hideConditions))
    this.view.render(true);
  }

  private filterViewData(view: View, hideConditions: {fields, values}[]) {
    if (!view.geometries.length) return;

    // @ts-ignore
    const axis = Array.from(new Set(view.geometries.map(geo => geo.customOption?.yAxis)))[0];
    if (axis) {
      if (hideConditions.some(i => i.fields.includes('yAxis') && i.values.map(i => String(i)).includes(axis))) {
        view.filter(axis, (value, data) => {
          const needHide = hideConditions.length && hideConditions.find(item => {
            return item.fields.every((k, i) => k === 'yAxis' ? String(item.values[i]) === axis : String(item.values[i]) === String(data[k]))
          })
          return !needHide;
        })
      } else {
        view.filter(axis, () => true)
      }
    } else {
      view.filter('value', (value, data) => {
        const needHide = hideConditions.length && hideConditions.find(item => {
          return item.fields.every((k, i) => String(item.values[i]) === String(data[k]))
        })
        return !needHide;
      })
    }
  }

  protected clearEvents() {
    const view = this.view;
    view.off('legend:click', this.onClick)
  }
}
