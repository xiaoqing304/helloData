export interface DragEvent<T = any> {
  event: MouseEvent | TouchEvent;
  position: {x: number, y: number, width?: number, height?: number};
  data: T;
  key?: string;
}
