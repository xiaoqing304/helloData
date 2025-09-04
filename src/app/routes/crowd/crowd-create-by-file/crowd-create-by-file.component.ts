import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { UploadChangeParam } from 'ng-zorro-antd/upload';
import { UploadFile } from 'ng-zorro-antd/upload';
import { Observable, Observer, of } from 'rxjs';
import { catchError, shareReplay, map, filter, tap,  } from "rxjs/operators";
import { Validators, FormGroup, FormControl, ValidationErrors, FormBuilder } from '@angular/forms';
import { CrowdService} from 'src/app/core/services/crowd.service';
import { CommonService } from 'src/app/core/services/common.service';
import {TtI18nBase} from "../../../shared/i18n/tt-i18n.base";
import {I18nService} from "../../../core/services/i18n.service";
import {CrowdNameSpaceModel, EmployeeModel} from "../../../interface/crowd";

import {TrackServerReqService} from "../../../core/services/track-server-req.service";




@Component({
  selector: 'app-crowd-create-by-file',
  templateUrl: './crowd-create-by-file.component.html',
  styleUrls: ['./crowd-create-by-file.component.css']
})
export class CrowdCreateByFileComponent extends TtI18nBase implements OnInit {
  @Input()set userInfo (v: string){
    const managers = this.group.get("managers").value as Array<String>;
    managers.push(v);
  }
  uploadUrl = "/crowd/upload";
  flieType = 'local';
  currentFile: UploadFile;//当前上传的文件
  cohortId = '';
  allEmployees: EmployeeModel[] = [];
  allBusinessType: CrowdNameSpaceModel[] = [];

  group: FormGroup = this.defaultGroupFrom();

  constructor(
    private commonService: CommonService,
    private msg: NzMessageService,
    private fb: FormBuilder,
    private crowdService: CrowdService,
    protected i18nService: I18nService,
    private tsr: TrackServerReqService,
    private changeDetectorRef:ChangeDetectorRef
  ) {
    super(i18nService)
  }

  get appId() {
    return this.tsr.currentApp.projectId;
  }



  ngOnInit() {
    this.crowdService.getAllNameSpace().subscribe(x => {
      this.allBusinessType = x;
    });
    // this.crowdService.getEmployeesCache().subscribe(allEmployees => {
    //   this.allEmployees = allEmployees;
    // });

  }

  handleChange({ file, fileList }: UploadChangeParam): void {
    const status = file.status;
    if (status !== 'uploading') {
    }
    if (status === 'done') {
      this.msg.success(`${file.name} 上传成功。`);
      this.currentFile = file;
      try {
        this.cohortId = file.response.id;
        console.log(this.cohortId);
      } catch (error) {
        console.log(error);
      }
    } else if (status === 'error') {
      this.msg.error(`${file.name} 上传失败。`);
    } else {
      console.log(status, file.error);
    }
  }
  beforeUpload = (file: UploadFile, _fileList: UploadFile[]) => {
    console.log(_fileList);
    return new Observable((observer: Observer<boolean>) => {
      const hasNoFile = this.currentFile == null;
      if (!hasNoFile) {
        this.msg.error('只能上传一个文件，如需更改，请删除当前上传的文件。');
        observer.complete();
        return;
      }
      const isLt100M = file.size! / 1024 / 1024 < 100;
      if (!isLt100M) {
        this.msg.error('文件不能大于100M!');
        observer.complete();
        return;
      }
      observer.next(hasNoFile && isLt100M);
      observer.complete();
    });
  };
  removeFile = (file: UploadFile) => {
    if (this.currentFile.url == file.url) {
     this.currentFile = null;
    }
    return true;
  };

  // 去掉名称的前后空格
  nameChange(e: MouseEvent) {
    const realName = this.group.get("name").value.trim();
    this.group.patchValue({"name": realName});
  }

  private defaultGroupFrom() {
    return this.fb.group({
      dataCaliber: ["userId", Validators.required],
      name: [
        "",
        [Validators.required],
        [
          (control: FormControl): Observable<ValidationErrors | null> =>
            this.crowdService.getCrowdListCache().pipe(
              map(v =>
                v.find(i => i.name == control.value.trim())
                  ? { duplicated: true }
                  : null
              ),
              catchError(() => of(null))
            )
        ]
      ],
      datasource_id: [this.appId],
      description: ["", Validators.required],
      managers: [[], Validators.required],
      api_enable: [false],
      api_namespace: ["oms"],
      analysis_enable: [true], //固定写死 不需要传入后端
      api_duration_start: [Date.now(), Validators.required], //this.group.setControl("api_duration_start", this.fb.control(Date.now()));
      api_duration_days: [7],
    });
  }

}
