import {Directive, ViewContainerRef} from '@angular/core';

@Directive({
  selector: '[ModalHost]'
})
export class ModalHostDirective {

  constructor(public viewContainerRef: ViewContainerRef) { }

}

