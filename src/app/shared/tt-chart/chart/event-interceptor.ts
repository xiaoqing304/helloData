type EventListenerFn = typeof HTMLCanvasElement.prototype.addEventListener;

const adFn: EventListenerFn = HTMLCanvasElement.prototype.addEventListener;

const interceptorListenerFn: EventListenerFn = function (eventType, listener, options) {
  let fn = listener;
  if (
    eventType === 'touchstart'
    || eventType === 'touchmove'
    || eventType === 'touchend'
  ) {
    fn = function (ev) {
      if (getComputedStyle(document.documentElement).transform !== 'none') {
        fixXY(ev);
      }
      listener.call(this, ev)
    }
  }
  adFn.call(this, eventType, fn, options);
}


function fixXY(ev: TouchEvent | MouseEvent) {
  let clientInfo: MouseEvent | Touch = ev as MouseEvent;
  if ((ev as TouchEvent).touches) {
    if (ev.type === 'touchend') {
      clientInfo = (ev as TouchEvent).changedTouches[0];
    } else {
      clientInfo = (ev as TouchEvent).touches[0];
    }
  }

  const {clientX, clientY} = clientInfo
  Object.defineProperty(clientInfo, 'clientX', {
    value: clientY,
    writable: false
  })
  Object.defineProperty(clientInfo, 'clientY', {
    value: clientX,
    writable: false
  })
}

HTMLCanvasElement.prototype.addEventListener = interceptorListenerFn;

