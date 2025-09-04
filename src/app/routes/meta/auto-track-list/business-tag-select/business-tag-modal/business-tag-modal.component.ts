import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';

@Component({
  selector: 'app-business-tag-modal',
  templateUrl: './business-tag-modal.component.html',
  styleUrls: ['./business-tag-modal.component.less']
})
export class BusinessTagModalComponent implements OnInit {

  tagForm = this.Form.group({
    labelName: ['',Validators.required], 
    labelRemark: ['',],
  })

  constructor(
    private Form: FormBuilder,
  ) { }

  ngOnInit(): void {
  }

}
