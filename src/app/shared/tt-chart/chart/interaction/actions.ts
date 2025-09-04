import ElementHighlight, {STATUS_ACTIVE, STATUS_UNACTIVE} from "@antv/g2/lib/interaction/action/element/highlight";
import Element from "@antv/g2/lib/geometry/element";
import ListHighlight from "@antv/g2/lib/interaction/action/component/list-highlight";
import {IList, ListItem} from "@antv/g2/lib/dependents";

export class CustomElementHighlight extends ElementHighlight {

  setHighlight(allElement: Element[], highlightElements: Element[]) {
    this.setHighlightBy(allElement, (el) => {
      return highlightElements.includes(el);
    }, true);
  }
}

export class CustomListHighlight extends ListHighlight {

  setHighlight(component, item: ListItem) {
    this.setItemState(component, item, true)
  }
  highlightOthers(component, item: ListItem) {
    component.getItems().forEach(i => {
      if (i !== item && !i.inactive) {
        this.setItemState(component, i, true)
      }
    })
  }
}
