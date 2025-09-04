import {Interaction, View} from "@antv/g2";
import Context from "@antv/g2/lib/interaction/context";
import {CustomElementHighlight} from "./actions";
import ListActive from "@antv/g2/lib/interaction/action/component/list-active";
import {STATUS_ACTIVE} from "@antv/g2/lib/interaction/action/element/highlight";

export class CustomLegendHighlight extends Interaction {
  elHighlightAction: CustomElementHighlight;
  protected initEvents() {
    this.initContext();
    const view = this.view;
    view.on('legend:mouseenter', this.onMouseEnter)
    view.on('legend:mouseleave', this.onMouseLeave)
  }

  private initContext() {
    const ctx = new Context(this.view);
    this.elHighlightAction = new CustomElementHighlight(ctx);
  }

  onMouseEnter = ev => {
    this.changeActiveStatus(ev, true);
    this.setHighlight(ev.target.get('delegateObject')?.item)
  }
  onMouseLeave = ev => {
    this.elHighlightAction.clear();
    this.changeActiveStatus(ev, false);
  }

  changeActiveStatus(ev, status: boolean) {
    const target = ev.target;
    const delegateObject = target.get('delegateObject');
    const legend = this.view.getComponents().find(i => i.type === 'legend');
    const legendComponent = legend.component as any;
    if (delegateObject.item) {
      legendComponent.setItemState(delegateObject.item, STATUS_ACTIVE, status)
    }
  }

  setHighlight(item) {
    if (!item) return;
    this.setViewElementHighlight(this.view, item);
    this.view.views.forEach(view => {
      this.setViewElementHighlight(view, item);
    })
  }

  private setViewElementHighlight(view: View, item) {
    view.geometries.forEach(geometry => {
      // @ts-ignore
      const opt = geometry.customOption;
      const highlightElements = geometry.elements.filter(el => {
        let data = el.getData();
        if (Array.isArray(data)) {
          data = data[0]
        }
        return item.value.fields.every((k, i) => {
          if (k === 'yAxis') {
            return opt?.[k] === item.value.values[i];
          } else {
            return data[k] === item.value.values[i];
          }
        })
      })
      this.elHighlightAction.setHighlight(geometry.elements, highlightElements);
    });
  }

  protected clearEvents() {
    this.elHighlightAction = null;
    const view = this.view;
    view.off('legend:mouseenter', this.onMouseEnter)
    view.off('legend:mouseleave', this.onMouseLeave)
  }
}


