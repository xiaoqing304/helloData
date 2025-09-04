import { Injectable, OnDestroy } from '@angular/core';
import { OverlayContainer } from '@angular/cdk/overlay';

@Injectable()
export class CustomOverlayContainer extends OverlayContainer {

  _createContainer(): void {
    let container = document.querySelector('.cdk-overlay-container')
    if (!container) {
      super._createContainer()
    } else {
      // @ts-ignore
      this._containerElement = container;
    }
  }
}
