import {Interaction, View} from "@antv/g2";
import {CustomElementHighlight} from "./actions";
import Context from "@antv/g2/lib/interaction/context";

export class HighlightGroup extends Interaction {
  elHighlightAction: CustomElementHighlight;
  protected initEvents() {
    this.initContext();
    const view = this.view;
    view.on('element:mouseenter', this.onMouseEnter)
    view.on('element:mouseleave', this.onMouseLeave)
  }

  private initContext() {
    const ctx = new Context(this.view);
    this.elHighlightAction = new CustomElementHighlight(ctx);
  }

  onMouseEnter = ev => {
    this.setHighlight(ev.data.data)
  }
  onMouseLeave = ev => {
    this.elHighlightAction.clear();
  }

  setHighlight(data) {
    if (!data) return;
    this.setViewElementHighlight(this.view, data);
  }

  private setViewElementHighlight(view: View, data) {
    if (!view.parent) {
      return
    }
    view.parent.views.forEach(viewItem => {
      viewItem.geometries.forEach(geometry => {
        const highlightElements = geometry.elements.filter(el => {
          return el.getData() === data;
        })
        this.elHighlightAction.setHighlight(geometry.elements, highlightElements);
      })
    })
  }

  protected clearEvents() {
    this.elHighlightAction = null;
    const view = this.view;
    view.off('element:mouseenter', this.onMouseEnter)
    view.off('element:mouseleave', this.onMouseLeave)
  }
}
