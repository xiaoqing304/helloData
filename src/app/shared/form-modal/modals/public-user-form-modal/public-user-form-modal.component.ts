import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {TtI18nBase} from "../../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";
import { CommonService } from 'src/app/core/services/common.service';
import { Dataset, TableField } from 'src/app/interface/base';
import { distinctUntilChanged, map, startWith, switchMap, tap } from 'rxjs/operators';
import { forkJoin, throwError } from 'rxjs';
import { MetaService, Tables } from 'src/app/core/services/meta.service';
import { TrackServerReqService } from 'src/app/core/services/track-server-req.service';
import { AppInfo } from 'src/app/interface/track-meta';
import { NzNotificationService } from 'ng-zorro-antd';

@Component({
  selector: 'app-public-user-form-modal',
  templateUrl: './public-user-form-modal.component.html',
  styleUrls: ['./public-user-form-modal.component.less']
})
export class PublicUserFormModalComponent extends TtI18nBase implements OnInit{
  dataset = this.cs.getDatasetCache();
  formGroup: FormGroup;
  dataTypes = ["string", "boolean", "short", "int", "long", "float", "double","array"];
  submitLoading = false
  columnDetailLoading = false
  dimensionTables : Tables[] = []
  actorList :TableField[] = []
  dimensionFields  :TableField[]= []

  @Output() createSuccess = new EventEmitter();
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
      const paramsArr = ['table_id','alias','source_name','data_type','description','actor_key','time_key','groupable','aggregable','samples_default']

      const needParams = ['alias','source_name','data_type']
      for (const key of needParams) {
        if (!this.formGroup.get(key).value) return
      }
      const params = {}
      for (const key of paramsArr) {
        params[key] = this.formGroup.get(key).value
      }
    return  this.cs.createOriginalColumn({...params,category_type:2,field_type:'original_column'}).pipe(tap(v =>{
      this.notification.success('创建成功','')
    },error =>{
      this.notification.error('创建失败','')
    }))
  }

  getFormValue(){
    return this.formGroup.getRawValue()
  }

}
