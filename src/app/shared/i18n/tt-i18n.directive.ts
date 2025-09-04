import {
  AfterViewChecked,
  Directive,
  ElementRef,
  Input,
} from '@angular/core';
import {I18nService} from "../../core/services/i18n.service";

@Directive({
  selector: '[ttI18n]'
})
export class TtI18nDirective implements AfterViewChecked {

  @Input('ttI18n') textKey: string;
  @Input() ttI18nValue: string;
  @Input() ttI18nPlaceholder: string;
  @Input() ttI18nTitle: string;
  @Input() ttI18nVariables: any[];

  prevValues: {[k: string]: string} = {};
  constructor(
    public elementRef: ElementRef,
    private i18nService: I18nService
  ) {
  }

  ngAfterViewChecked () {
    this.checkChange();
  }

  checkChange() {
    ['textKey', 'ttI18nValue', 'ttI18nPlaceholder', 'ttI18nTitle'].forEach(key => this.setText(key))
  }

  setText(key: string) {
    if (this.elementRef?.nativeElement && this[key]) {
      let text = this.i18nService.getText(this[key], ...(this.ttI18nVariables || []));
      if (text === undefined || text === this.prevValues[key]) return;
      this.prevValues[key] = text;
      switch (key) {
        case 'textKey':
          this.elementRef.nativeElement.innerText = text;
          break;
        case 'ttI18nValue':
          this.elementRef.nativeElement.value = text;
          break;
        case 'ttI18nPlaceholder':
          this.elementRef.nativeElement.placeholder = text;
          break;
        case 'ttI18nTitle':
          this.elementRef.nativeElement.title = text;
          break;
      }
    }
  }

}
