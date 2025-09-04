import {registerShape} from "@antv/g2";
import {getLineMarker} from "@antv/g2/lib/geometry/shape/line/util";
import {Point, RangePoint, ShapeInfo, ShapeMarkerCfg} from "@antv/g2/lib/interface";
import {getStyle} from "@antv/g2/lib/geometry/shape/util/get-style";
import {getPathPoints} from "@antv/g2/lib/geometry/shape/util/get-path-points";
import {getLinePath, getSplinePath} from "@antv/g2/lib/geometry/shape/util/path";
import {each, isArray} from "@antv/util";
import {splitPoints} from "@antv/g2/lib/geometry/shape/util/split-points";
import {getRectPath} from "@antv/g2/lib/geometry/shape/interval/util";

const shapeStyles = {
  'smooth-dash': {lineDash: [2, 3], lineWidth: 2},
  'smooth-dot': {lineDash: [1, 3], lineWidth: 1, lineCap: "round"}
}

const dash = createSmoothLineCfg('dash')
const dot = createSmoothLineCfg('dot')

registerShape('line', 'smooth-dash', dash)
registerShape('area', 'smooth-dash', dash)
registerShape('line', 'smooth-dot', dot)
registerShape('area', 'smooth-dot', dot)

registerShape('interval', 'light-rect', {
  draw(cfg: ShapeInfo, container) {
    const style = getStyle(cfg, true, true);
    const path = this.parsePath(getRectPath(cfg.points as Point[]));

    return container.addShape('path', {
      attrs: {
        ...style,
        lineDash: cfg.isInCircle ? [] : [2, 2],
        fillOpacity: .4,
        path,
      },
      name: 'interval',
    });
  },
  getMarker(markerCfg: ShapeMarkerCfg) {
    const { color, isInPolar } = markerCfg;
    if (isInPolar) {
      return {
        symbol: 'circle',
        style: {
          r: 4.5,
          stroke: '#666',
          fill: color,
          fillOpacity: .4
        },
      };
    }

    return {
      symbol: 'square',
      style: {
        r: 4,
        stroke: '#666',
        lineDash: [2, 2],
        fill: color,
        fillOpacity: .4
      },
    };
  },
});

function createSmoothLineCfg(shapeType: 'dash' | 'dot') {
  const style = getLineShapeStyle('smooth-' + shapeType)
  return {
    draw(cfg, container) {
      const { start, end } = this.coordinate;
      const constraint = [
        [start.x, end.y],
        [end.x, start.y],
      ];
      const attrs = getShapeAttrs(cfg, true, constraint);
      return container.addShape({
        type: 'path',
        attrs: {...attrs, ...style},
        name: 'line',
      });
    },
    getMarker(markerCfg) {
      const cfg = getLineMarker(markerCfg, shapeType);
      return {...cfg, style: {...cfg.style, ...style}}
    },
  }
}

export function getLineShapeStyle(type) {
  return shapeStyles[type] || {}
}

function getShapeAttrs(cfg: ShapeInfo, smooth?: boolean, constraint?: any[]) {
  const { isStack, connectNulls, isInCircle, showSinglePoint } = cfg;
  const shapeAttrs: any = {...getStyle(cfg, true, false, 'lineWidth'), lineDash: [2, 2]};


  const points = getPathPoints(cfg.points, connectNulls, showSinglePoint); // 根据 connectNulls 值处理 points
  let path = [];
  for (let i = 0, len = points.length; i < len; i++) {
    const eachLinePoints = points[i];
    path = path.concat(getPath(eachLinePoints, isInCircle, isStack, smooth, constraint, shapeAttrs));
  }
  shapeAttrs.path = path;

  return shapeAttrs;
}

function getSinglePath(
  points: Point[],
  isInCircle: boolean,
  smooth?: boolean,
  constraint?: any[],
  style?
) {
  if (points.length === 1) {
    // 只有一个点时
    return [
      ['M', points[0].x, points[0].y - style.lineWidth / 2],
      ['L', points[0].x, points[0].y],
      ['L', points[0].x, points[0].y + style.lineWidth / 2],
    ];
  }

  let path;
  if (!smooth) {
    path = getLinePath(points, false);
    if (isInCircle) {
      path.push(['Z']);
    }
  } else {
    // 直角坐标系下绘制曲线时限制最大值、最小值
    if (isInCircle && points.length) {
      points.push({ x: points[0].x, y: points[0].y });
    }
    path = getSplinePath(points, false, constraint);
  }

  return path;
}

function getRangePath(
  points: RangePoint[],
  isInCircle: boolean,
  isStack?: boolean,
  smooth?: boolean,
  constraint?: any[],
  style?
) {
  const topPoints = [];
  const bottomPoints = [];
  each(points, (point: RangePoint) => {
    const result = splitPoints(point);
    topPoints.push(result[1]); // 上边
    bottomPoints.push(result[0]); // 底边
  });

  const topPath = getSinglePath(topPoints, isInCircle, smooth, constraint, style);
  const bottomPath = getSinglePath(bottomPoints, isInCircle, smooth, constraint, style);
  if (isStack) {
    return topPath;
  }
  return topPath.concat(bottomPath);
}

function getPath(
  points: Point[] | RangePoint[],
  isInCircle: boolean,
  isStack?: boolean,
  smooth?: boolean,
  constraint?: any[],
  style?
) {
  if (points.length) {
    const first = points[0];

    return isArray(first.y)
      ? getRangePath(points as RangePoint[], isInCircle, isStack, smooth, constraint, style)
      : getSinglePath(points as Point[], isInCircle, smooth, constraint, style);
  }
  return [];
}
