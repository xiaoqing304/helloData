import { Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {Router} from "@angular/router";
import {FormBuilder, Validators} from "@angular/forms";
import {TrackServerReqService} from "../../../../core/services/track-server-req.service";
import {VariableInfo, VariableUpdateInfo} from "../../../../interface/track-meta";

@Component({
  selector: 'app-variable-form',
  templateUrl: './variable-form.component.html',
  styleUrls: ['./variable-form.component.less']
})
export class VariableFormComponent implements OnInit {

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private trackServerReqService: TrackServerReqService
  ) {
    this.statusChanges()
   }

  private eInfo: VariableInfo;

  @Output() statusChange = new EventEmitter<{dirty: boolean, valid: boolean}>()
  @Input() set eventInfo(v: VariableInfo) {
    this.eInfo = v;
    this.initForm()
  };
  @Input() isDraw:any;

  ngOnInit(): void {
  }

  form = this.fb.group({
    variableLevel: ['eventLevel'],
    variableDesc:  ['',Validators.required],
    variableName:  ['',Validators.required],
    variableType: ['',Validators.required],
    variableRemark: [''],
    variableStatus: [''],
  })


  businessList = [
    {key: 'STRING',value: '字符串'},
    {key: 'DOUBLE',value: '小数'},
    {key: 'INT',value: '整数'}
  ]

  initForm() {
    this.form.reset(this.eInfo);
  }

  resetForm(params) {
    this.eInfo = params;
    this.initForm();
    this.statusChanges()
  }

  statusChanges() {
    this.form.statusChanges.subscribe(v => {
      const {valid} = this.form;
      const currentForm = this.form.getRawValue();
      let dirty = false;

      ['variableName','variableType','variableDesc','variableRemark'].forEach(key => {
        if(currentForm[key] !== this.eInfo[key]) {
          dirty = true
        }
      })

      this.statusChange.next({dirty, valid});
    })
  }
 
}
