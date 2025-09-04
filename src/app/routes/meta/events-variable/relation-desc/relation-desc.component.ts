import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';

@Component({
  selector: 'app-relation-desc',
  templateUrl: './relation-desc.component.html',
  styleUrls: ['./relation-desc.component.less']
})
export class RelationDescComponent implements OnInit {
  value = ''
  @Input() set relationDesc(v){
     this.value = v
  }
  @Output() keyupEnter = new EventEmitter()

  get relationDesc(){
    return this.value
  }
  constructor() { }
  
  ngOnInit(): void {
  }

  getRelationDesc(){
    return this.value
  }
  onKeyup(){
    this.keyupEnter.emit(this.value)
    
  }

}
