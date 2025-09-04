import {
  Component,
  OnInit,
  AfterViewInit,
  ChangeDetectorRef, ViewChild, HostBinding,
} from "@angular/core";
import { Router } from "@angular/router";
import { CrowdService } from "src/app/core/services/crowd.service";
import { CommonService } from "src/app/core/services/common.service";
import {NzMessageService, NzModalService} from "ng-zorro-antd";
import { FormBuilder} from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import { I18nService } from "../../../core/services/i18n.service";
import { TtI18nBase } from "../../../shared/i18n/tt-i18n.base";
import {Observable} from "rxjs";
import {CrowdFormComponent} from "../../../shared/form-modal/modals/crowd-form/crowd-form.component";
import {CrowdHistory} from "../../../interface/crowd";
import { DeviceService } from "src/app/core/services/device.service";

@Component({
  selector: "app-crowd-create",
  templateUrl: "./crowd-create.component.html",
  styleUrls: ["./crowd-create.component.less"],
})
export class CrowdCreateComponent extends TtI18nBase implements OnInit {
  @ViewChild(CrowdFormComponent, {static: false}) formComp: CrowdFormComponent;
  constructor(
    private fb: FormBuilder,
    private crowdService: CrowdService,
    private commonService: CommonService,
    private msg: NzMessageService,
    private router: Router,
    private routerForRecive: ActivatedRoute,
    protected i18nService: I18nService,
    private nzModalService: NzModalService,
    private deviceService:DeviceService
  ) {
    super(i18nService)
  }

  title: String = "";
  crowdId: string;
  forCopy: boolean = false;
  loaded: boolean = false;
  saveSuccess = false;
  @HostBinding('class.is_mobile') get isMobile () {
    return this.deviceService.isMobile;
  }
  ngOnInit() {
    this.routerForRecive.queryParams.subscribe((queryParams) => {
      this.loaded = true;
      if (queryParams.hasOwnProperty("id") && queryParams.id.length) {
        //携带了id 说明是编辑状态
        this.title = "编辑人群";
        this.crowdId = queryParams.id;

      } else {
        this.title = "创建新人群";
      }
      if (queryParams.hasOwnProperty("copy") && queryParams.copy == "true") {
        this.forCopy = true;
        this.title = "复制人群";
      }
    });
  }


  onSave(success) {
    this.saveSuccess = success;
    if (success) {
      this.router.navigate(["/crowd/user-management"], {
        state: { refresh: true },
      });
    }
  }

  return() {
    this.router.navigate(["/crowd/user-management"], {});
  }

  canDeactivate(): Observable<boolean> {
    return new Observable(subscriber => {
      if (!this.formComp.group.dirty || this.saveSuccess) {
        subscriber.next(true)
        subscriber.complete();
        return;
      }
      this.nzModalService.confirm({
        nzTitle: '当前页面有未保存的更改',
        nzContent: '退出页面将会丢失更改，确认退出吗？',
        nzOnCancel() {
          subscriber.next(false)
          subscriber.complete();
        },
        nzOnOk() {
          subscriber.next(true)
          subscriber.complete();
        }
      })
    })
  }

  historyData: CrowdHistory;
  changeEditData(event) {
    if (!this.formComp.group.dirty || this.saveSuccess) {
      this.historyData = event;
      this.formComp.setHistoryData(event?.detail)
    } else {
      this.nzModalService.confirm({
        nzTitle: '当前页面有未保存的更改',
        nzContent: '确认使用历史版本覆盖当前的更改吗？',
        nzOnCancel() {},
        nzOnOk: () => {
          this.historyData = event;
          this.formComp.setHistoryData(event?.detail)
        }
      })
    }
  }
}
