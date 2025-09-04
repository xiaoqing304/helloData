import { registerGeometryLabelLayout } from '@antv/g2';
import {BBox} from "@antv/g2/esm/util/bbox";

// Step 1: 定义 label 布局函数
function hideOverlap(items: any[], labels: any[], shapes: any[], region: BBox) {
  const done = [];
  for (let i = labels.length - 1; i >= 0; i--) {
    const label = labels[i];
    const labelBBox = label.getCanvasBBox() as BBox; // 文本有可能发生旋转
    if (hasOverlap(labelBBox, done)) {
      label.remove(true);
    } else {
      done.push(labelBBox);
    }
  }
}

function hasOverlap(item: BBox, list: BBox[], ratio = 0.2) {
  const {minX: x1, maxX: x2, minY: y1, maxY: y2} = item;
  for (let i = 0; i < list.length; i++) {
    const {minX, maxX, minY, maxY} = list[i];
    const overlapS = Math.max(0, Math.min(x2, maxX) - Math.max(x1, minX))
      * Math.max(0, Math.min(y2, maxY) - Math.max(y1, minY));
    if (overlapS / (x2 - x1) * (y2 - y1) > ratio) {
      return true
    }
  }
  return false;
}

//
// Step 2: 注册 label 布局函数
registerGeometryLabelLayout('app-hide-overlap', hideOverlap);
