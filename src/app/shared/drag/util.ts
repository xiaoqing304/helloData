export function getPos(ev: MouseEvent | TouchEvent): {x: number, y: number} {
  let clientInfo: MouseEvent | Touch = ev as MouseEvent;
  if ((ev as TouchEvent).touches) {
    if (ev.type === 'touchend') {
      clientInfo = (ev as TouchEvent).changedTouches[0];
    } else {
      clientInfo = (ev as TouchEvent).touches[0];
    }
  }
  return {
    x: clientInfo.clientX,
    y: clientInfo.clientY,
  };
}


export function realStyle(_elem, _style?: string) {
  var computedStyle;
  if ( typeof _elem.currentStyle != 'undefined' ) {
    computedStyle = _elem.currentStyle;
  } else {
    computedStyle = document.defaultView.getComputedStyle(_elem, null);
  }

  return _style ? computedStyle[_style] : computedStyle;
}

export function copyComputedStyle(form: HTMLElement, to: HTMLElement) {
  var s = realStyle(form);
  for ( var i in s ) {
    // Do not use `hasOwnProperty`, nothing will get copied
    if ( typeof i == "string" && i != "cssText" && !/\d/.test(i) ) {
      // The try is for setter only properties
      try {
        to.style[i] = s[i];
        // `fontSize` comes before `font` If `font` is empty, `fontSize` gets
        // overwritten.  So make sure to reset this property. (hackyhackhack)
        // Other properties may need similar treatment
        if ( i == "font" ) {
          to.style.fontSize = s.fontSize;
        }
      } catch (e) {}
    }
  }
}

export function copyStyles(form: HTMLElement, to: HTMLElement) {
  if (form instanceof HTMLElement && to instanceof HTMLElement) {
    copyComputedStyle(form, to);
    Array.from(form.children).forEach((el, i) => {
      copyStyles(el as HTMLElement, to.children[i] as HTMLElement)
    })
  }
}

export function copyNode(el: HTMLElement): HTMLElement {
  const copy = el.cloneNode(true) as HTMLElement;
  copyStyles(el, copy);
  return copy
}
