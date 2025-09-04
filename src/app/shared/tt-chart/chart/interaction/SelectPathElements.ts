import {Interaction, View} from "@antv/g2";
import {CustomElementHighlight} from "./actions";
import Context from "@antv/g2/lib/interaction/context";
import {PathLink, PathNode} from "../interface";

export class SelectPathElements extends Interaction {
  elHighlightAction: CustomElementHighlight;
  selected: any[] = [];
  links: Set<PathLink> = new Set();
  nodes: Set<PathNode> = new Set();
  protected initEvents() {
    this.initContext();
    const view = this.view;
    view.on('element:click', this.onClick);
    view.on('element:mouseenter', this.onMouseEnter);
    view.on('element:mouseleave', this.onMouseLeave);
    view.on('customPathHighlight', ({nodes, links}) => this.highlightAssignElements(links, nodes))
    view.on('clearCustomPathHighlight', () => this.clearAssignLinkHighlight())
  }

  private initContext() {
    const ctx = new Context(this.view);
    this.elHighlightAction = new CustomElementHighlight(ctx);
  }

  onMouseEnter = ev => {
    const data = ev.data.data;
    if (data.type === 'node') {
      this.setViewElementHighlight([...data?.sourceLinks, ...data?.targetLinks] as PathLink[], [data])
    } else {
      this.setViewElementHighlight([data], [])
    }
  }
  onMouseLeave = ev => {
    this.setViewElementHighlight([], [])
  }

  highlightAssignElements(links: PathLink[] = [], nodes: PathNode[] = []) {
    this.nodes = new Set(nodes);
    this.links = new Set(links);
    this.setViewElementHighlight([], []);
  }
  clearAssignLinkHighlight() {
    this.nodes.clear();
    this.links.clear();
    this.setViewElementHighlight([], []);
  }

  onClick = ev => {
    const idx = this.selected.indexOf(ev.data.data);
    if (idx >= 0) {
      this.selected.splice(idx, 1);
    } else {
      this.selected = [ev.data.data];
      // todo 多选
      // this.selected.push(ev.data.data);
    }
    this.nodes = new Set()
    this.links = new Set()
    this.selected.forEach((item) => {
      if (item.type === 'node') {
        this.getLinkElements(item, 'target')
        this.getLinkElements(item, 'source')
      } else if (item.type === 'link') {
        this.getLinkElements(item);
      }
    })
    this.setViewElementHighlight([], [])
  }

  private setViewElementHighlight(links: PathLink[], nodes: PathNode[]) {
    this.elHighlightAction.clear();
    const allEls = [];
    const highEls = [];
    this.view.views.forEach(view => {
      view.geometries.forEach(geometry => {
        const highlightElements = view.id === 'top-link-view' ?
          geometry.elements
          : geometry.elements.filter(el => {
          const data: any = el.getData();
          if (view.id === 'link-view') {
            return this.links.has(data) || links.includes(data);
          } else if (view.id === 'node-view') {
            return this.nodes.has(data) || nodes.includes(data);
          } else {
            return false;
          }
        })
        if (highlightElements.length) {
          highEls.push(...highlightElements);
          allEls.push(...geometry.elements);
        }
      })
    })
    this.elHighlightAction.setHighlight(allEls, highEls);
  }

  protected clearEvents() {
    this.elHighlightAction = null;
    this.view.off('element:click', this.onClick);
    this.view.off('element:mouseenter', this.onMouseEnter)
    this.view.off('element:mouseleave', this.onMouseLeave)
  }

  getLinkElements(el: PathNode | PathLink, direct?: 'target' | 'source') {
    // @ts-ignore
    const nodeMap: {[k: string]: PathNode} = this.view.nodeMap;
    if (el.type === 'node') {
      this.nodes.add(el);
      el[`${direct}Links`].forEach(link => {
        this.links.add(link);
        this.nodes.add(nodeMap[link[direct]]);
        this.getLinkElements(nodeMap[link[direct]], direct);
      })
    } else {
      this.links.add(el);
      this.getLinkElements(nodeMap[el.source], 'source');
      this.getLinkElements(nodeMap[el.target], 'target');
    }

  }

}


