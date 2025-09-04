import { Component, OnInit,Output, EventEmitter,Input } from '@angular/core';

@Component({
  selector: 'app-common-draw',
  templateUrl: './common-draw.component.html',
  styleUrls: ['./common-draw.component.less']
})
export class CommonDrawComponent implements OnInit {

  constructor() { }

  @Input() showSave:false;
  @Output() cancel = new EventEmitter<any[]>()
  @Output() save = new EventEmitter<any[]>()
  
  get isDiff(){
    return location.href.includes('user-track-version')
  }

  ngOnInit(): void {
  }

  cancelFn() {
    this.cancel.emit()
  }
  saveFn() {
    this.showSave = false
    this.save.emit()
  }

}
