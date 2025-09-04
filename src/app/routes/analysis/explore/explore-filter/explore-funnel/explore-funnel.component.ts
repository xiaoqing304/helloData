import {Component, Input, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {FormBuilder, FormGroup, Validators} from "@angular/forms";
import {FunnelService} from "../../../../../core/services/funnel.service";
import {FormModalService} from "../../../../../shared/form-modal/form-modal.service";
import {FunnelSelectComponent} from "./funnel-select/funnel-select.component";
import {Subscription} from "rxjs";
import {distinctUntilChanged} from "rxjs/operators";

@Component({
  selector: 'app-explore-funnel',
  templateUrl: './explore-funnel.component.html',
  styleUrls: ['./explore-funnel.component.css']
})
export class ExploreFunnelComponent implements OnInit, OnDestroy {

  funnelForm: FormGroup;
  funnelSub: Subscription;
  @Input() group: FormGroup;
  @ViewChild(FunnelSelectComponent, {static: false}) funnelSelComp: FunnelSelectComponent;
  constructor(
    private formModalService: FormModalService,
    private funnelService: FunnelService,
    private fb: FormBuilder
  ) { }

  ngOnInit(): void {
    const parent = this.group.get('drill_state') as FormGroup;
    const funnelForm = parent.get('funnel_param') as FormGroup;
    if (funnelForm) {
      this.funnelForm = funnelForm;
    } else {
      this.funnelForm = this.fb.group({funnel_id: [null, Validators.required], detail: []});
      parent.setControl('funnel_param', this.funnelForm);
      this.funnelForm.setParent(parent);
    }
    this.funnelSub = this.funnelForm.get('funnel_id').valueChanges
      .pipe(distinctUntilChanged())
      .subscribe(v => this.updateDetail(v))
  }

  ngOnDestroy() {
    this.funnelSub.unsubscribe();
  }

  createFunnel() {
    this.formModalService.showFunnelModal('New', this.group.get('table').value).subscribe(v => {
      if (v.status === 'Success') {
        this.funnelSelComp.fetchFunnelList((list) => {
          const funnel = list.find(i => i.name === v.data.name);
          if (funnel) {
            this.funnelForm.patchValue({funnel_id: funnel.id});
            this.updateDetail(funnel.id)
          } else {
            console.error('漏斗不存在')
          }
        });
      }
    })
  }

  updateDetail(id) {
    console.log('Change', id)
    if (!id) {
      this.funnelForm.patchValue({detail: null});
      return
    }
    this.funnelService.getFunnelDetail({funnel_id: id}).subscribe(v => {
      this.funnelForm.patchValue({detail: v});
    })
  }
}
