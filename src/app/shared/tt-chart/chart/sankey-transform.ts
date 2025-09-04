/*
 * for Sankey Diagram
 * graph data required (nodes, edges)
 */
import DataSet from "@antv/data-set";
import {sum} from "./utils";
import {PathLink, PathNode} from "./interface";

const registerTransform = DataSet.registerTransform;

interface Node extends PathNode {
  targetLinks: PathLink[];
  sourceLinks: PathLink[];
  computedDepth?: number;
  height: number;
  x?: number[];
  y?: number[]
}

const DEFAULT_OPTION = {
  margin: .015, // 垂直间距比率
  width: .01, // 宽度比率
  max: .6, // 最大高度
  min: 0.005 // 最小高度
}


function transform(dv, options) {
  const nodes = computeNodeLinks(dv.nodes, dv.edges);
  computeNodeValues(nodes)
  const depthNodeList = computeDepth(nodes);
  computePosition(nodes, depthNodeList, dv.edges);
  dv.nodes.forEach((node, i) => {
    node.type = 'node';
    node.x = nodes[i].x;
    node.y = nodes[i].y;
    node.sourceLinks = nodes[i].sourceLinks;
    node.targetLinks = nodes[i].targetLinks;
    node.depth = nodes[i].computedDepth;
    node.value = nodes[i].value;
  });
  dv.edges.forEach((edge, i) => {
    edge.type = 'link';
    edge.source = nodes[edge.source].name;
    edge.target = nodes[edge.target].name;
    edge.name = edge.source;
  })
}

registerTransform('custom-sankey', transform);

function computePosition(origin: Node[], depthNodeList: Node[][], links: PathLink[]) {
  const width = DEFAULT_OPTION.width;
  const edgeArea = (1 - depthNodeList.length * width) / (depthNodeList.length - 1);
  depthNodeList.forEach((col, depth) => {
    const colX = (edgeArea + width) * depth;
    const total = sum(col, v => v.value);
    const totalRate = 1 - (DEFAULT_OPTION.margin * (col.length + 1));
    // todo sort依据Option
    col.sort((a, b) => a.value - b.value);
    col.forEach(i => {
      i.height = Math.max(DEFAULT_OPTION.min, Math.min(DEFAULT_OPTION.max, i.value / total * totalRate));
      i.x = [colX, colX + width, colX + width, colX];
    })
    computeY(col);
  })

  origin.forEach(node => {
    node.sourceLinks.sort((a, b) =>
      origin[a.source].y[0] - origin[b.source].y[0])
    node.targetLinks.sort((a, b) =>
      origin[a.target].y[0] - origin[b.target].y[0])
  })
  computeLinkPosition(origin);
}

function computeY(colNodes: Node[]) {
  const totalHeight = sum(colNodes, v => v.height);
  const margin = (1 - totalHeight) / (colNodes.length + 1);
  let h = margin;
  colNodes.forEach((node, i) => {
    const y2 = h;
    const y1 = y2 + node.height
    h = y1 + margin;
    node.y = [y2, y2, y1, y1];
  })
}

/* points x: [x0, x1, x2, x3]; y: [y0, y1, y2, y3]
* y
* ↑
* --→ x
* 3---2
* |   |
* 0---1
*/

/* links x: [x0, x1, x2, x3]; y: [y0, y1, y2, y3]
* y
* ↑
* --→ x
* 0---2
* |   |
* 1---3
*/
function computeLinkPosition(origin: Node[]) {
  origin.forEach(node => {
    let y = node.y[0];
    node.targetLinks.forEach(link => {
      const linkHeight = Math.min(link.value / node.value, 1) * node.height;
      const targetNode = origin[link.target];
      link.x = [node.x[1], node.x[1], targetNode.x[0], targetNode.x[0]];
      link.y = link.y || [];
      if (y + linkHeight > node.y[2]) {
        // node.value < sum(edges.value), 且edge超出Node高度情况;
        link.y[1] = node.y[2] - linkHeight;
        link.y[0] = node.y[2];
      } else {
        link.y[1] = y;
        link.y[0] = y + linkHeight;
        y += linkHeight;
      }
    });
    y = node.y[0];
    node.sourceLinks.forEach(link => {
      const linkHeight = Math.min(link.value / node.value, 1) * node.height;
      link.y = link.y || [];
      if (y + linkHeight > node.y[3]) {
        link.y[3] = node.y[3] - linkHeight;
        link.y[2] = node.y[3];
      } else {
        link.y[3] = y;
        link.y[2] = y + linkHeight;
        y += linkHeight;
      }
    })
  })
}

function computeNodeValues(nodes: Node[]) {
  nodes.forEach(function (node) {
    if (!node.value) {
      node.value = Math.max(
        sum(node.sourceLinks, v => v.value),
        sum(node.targetLinks, v => v.value)
      );
    }
  });
}

function computeDepth(nodes: Node[]): Node[][] {
  const res: Node[][] = [];
  const first = nodes.filter(i => !i.sourceLinks.length);
  depthLoop(nodes, first);
  nodes.forEach(node => {
    res[node.computedDepth] = res[node.computedDepth] || [];
    res[node.computedDepth].push(node)
  })
  return res.filter(i => i);
}

function depthLoop(originNodes: Node[], nodes: Node[], depth = 0, fixDepth = false) {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.depth >= 0) { // 限定层级情况
      node.computedDepth = node.depth;
      depth = node.depth;
    } else {
      if (fixDepth) {
        node.computedDepth = depth
        const targetNodes = node.targetLinks.map(link => originNodes[link.target]);
        depthLoop(originNodes, targetNodes, depth + 1, fixDepth);
        continue;
      }
      if (node.computedDepth >= depth) {
        continue;
      } else {
        node.computedDepth = depth;
      }
    }
    const targetNodes = node.targetLinks.map(link => originNodes[link.target]);
    depthLoop(originNodes, targetNodes, depth + 1, node.computedDepth < depth && isNaN(node.depth));
  }
}

function computeNodeLinks(nodes, links): Node[] {
  const res: Node[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node: Node = {...nodes[i], targetLinks: [], sourceLinks: []};
    res.push(node);
    for (let j = 0; j < links.length; j++) {
      const link = links[j];
      if (link.target === i) {
        node.sourceLinks.push(link)
      } else if (link.source === i) {
        node.targetLinks.push(link)
      }
    }
  }
  return res;
}
