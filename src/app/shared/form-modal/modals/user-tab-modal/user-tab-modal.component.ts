import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {TtI18nBase} from "../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import { CommonService } from 'src/app/core/services/common.service';
import { Dataset, TableField } from 'src/app/interface/base';
import { forkJoin, throwError } from 'rxjs';
import { MetaService, Tables } from 'src/app/core/services/meta.service';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import { AppInfo } from 'src/app/interface/track-meta';
import { NzNotificationService } from 'ng-zorro-antd';
import {PublicUserFormModalComponent} from '../public-user-form-modal/public-user-form-modal.component';
import { tap } from 'rxjs/operators';
@Component({
  selector: 'app-user-tab-modal',
  templateUrl: './user-tab-modal.component.html',
  styleUrls: ['./user-tab-modal.component.less']
})
export class UserTabModalComponent extends TtI18nBase implements OnInit {
  dataset = this.cs.getDatasetCache();
  formGroup: FormGroup;
  dataTypes = ["string", "boolean", "short", "int", "long", "float", "double","array"];
  submitLoading = false
  columnDetailLoading = false
  dimensionTables : Tables[] = []
  actorList :TableField[] = []
  dimensionFields  :TableField[]= []
  currentIndex:number = 0

  @ViewChild(PublicUserFormModalComponent, {static: false}) original: PublicUserFormModalComponent;
  constructor(
    private fb: FormBuilder,
    private activatedRoute: ActivatedRoute,
    protected i18nService: I18nService,
    private cs: CommonService,
    private tsr: TrackServerReqService,
    private metaService: MetaService,
    private notification:NzNotificationService
  ) { 
    super(i18nService)
  }

  ngOnInit(): void {
    this.formInit()
    this.watchTableChange()
    this.getDimensionTables()
    this.getActorList()
    this.formGroup.get('lookup_table_id').valueChanges.subscribe(v =>{
      this.cs.getDimensionCache({ table_id: String(v) }).subscribe(value =>{
        this.dimensionFields = value.filter(f => f.actor_key)
     })
    })
  }
  get tableId(){
    return +location.href.split('/').pop()
  }

  getDimensionTables(){
    forkJoin([this.metaService.getTables(),this.tsr.getAppList()]).subscribe(([tables,appList]) =>{
       const currentApp = appList.find(app =>app.factTableId == this.tableId )
        this.dimensionTables = currentApp?.lookupTableIds.map(id =>{
         return tables.find(i =>i.id === id)
       })   
    })
  }


  formInit(){
    this.formGroup = this.fb.group({
      table: [null, Validators.required],
      table_id: [this.tableId], //数据源的ID，必填
      lookup_table_id:[-99999,Validators.required],
      join_key_1:['',Validators.required],
      join_key_2:['',Validators.required],
      alias: ['', Validators.required], //Familiar Name，必填
      source_name: [''], //由后端生成，形式类似于：DerivedColumn(91)
      field_type: ['original_column'],
      data_type: ['', Validators.required], //字段类型，由用户主动选择，必填
      description: [''],
      actor_key: [false],
      time_key: [false],
      groupable: [false],
      aggregable: [false],
      samples_default:[false],
      has_function:[false]
    })
  }

  getActorList(){
    this.cs.getDimensionCache({ table_id: String(this.tableId) }).subscribe(v =>{
       this.actorList = v.filter(f => f.actor_key)
       this.dimensionFields = v.filter(f => f.time_key)
    })
  }

  watchTableChange () {
    /** table的value */
    this.dataset.subscribe((v: Dataset[]) => {
      /** 初始化数据源 */
      this.formGroup.get('table').setValue(v.find(y => y.id === (this.tableId || 10)));
    });
  }


  submitForm(){
    if (this.currentIndex === 0) {
      const paramsArr = ['table_id','alias','source_name','data_type','description','actor_key','time_key','groupable','aggregable','samples_default']
      const formValue = this.original.getFormValue()

      const needParams = ['alias','source_name','data_type']
      for (const key of needParams) {
        if (!formValue[key]) return
      }
      const params = {}
      for (const key of paramsArr) {
        params[key] = formValue[key]
      }
      return this.cs.createLookupColumn({...params,category_type:4,field_type:'original_column'}).pipe(tap(v =>{
        this.notification.success('创建成功','')
      },error =>{
        this.notification.error('创建失败','')
      }))
    } else {
      const paramsArr = ['table_id','lookup_table_id','join_key_1','join_key_2','alias','source_name','data_type','description','actor_key','time_key','groupable','aggregable','samples_default','has_function']

      const needParams = ['lookup_table_id','join_key_1','join_key_2','alias','source_name','data_type']
      for (const key of needParams) {
        if (!this.formGroup.get(key).value) return
      }
      const params = {}
      for (const key of paramsArr) {
        params[key] = this.formGroup.get(key).value
      }
      return this.cs.createLookupColumn({...params,category_type:4,field_type:'lookup_column'}).pipe(tap(v =>{
        this.notification.success('创建成功','')
      },error =>{
        this.notification.error('创建失败','')
      }))
    }
  }
}
