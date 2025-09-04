import { Component, OnInit, Input } from '@angular/core';
import { FormGroup, FormBuilder, FormArray } from '@angular/forms';
import { deepCopy } from '@delon/util';
import { startWith, distinctUntilChanged, switchMap } from 'rxjs/operators';
import {CommonService} from "../../../../../core/services/common.service";
import {MetaService} from "../../../../../core/services/meta.service";
import {forkJoin} from "rxjs";
import {TableField} from "../../../../../interface/base";

@Component({
  selector: 'app-distribution-setting',
  templateUrl: './distribution-setting.component.html',
  styleUrls: ['./distribution-setting.component.less']
})
export class DistributionSettingComponent implements OnInit {

  @Input() group: FormGroup;
  actorFields: TableField[] = [];

  constructor(
    private fb: FormBuilder,
    private metaService: MetaService,
    private commonService: CommonService
  ) { }

  distributionGroup: FormGroup;

  ngOnInit() {
    this.distributionGroup = this.fb.group({
      max: this.fb.control(null),
      min: this.fb.control(null),
      step: this.fb.control(null),
      distribution_by: this.fb.group({
        func: this.fb.control('count_distinct'),
        dim: null,
        aggregator_title: this.fb.control('count unique ')
      }),
      actor_key_value: this.fb.control('actor_user_id'),
      auto_max: this.fb.control(null),
      auto_min: this.fb.control(null)
    });

    (this.group.get('drill_state') as FormGroup).setControl('distribute_param', this.distributionGroup);
    this.distributionGroup.setParent(this.group.get('drill_state') as FormGroup);

    this.distributionGroup.get('distribution_by.func').valueChanges.pipe(
      distinctUntilChanged(),
    ).subscribe( x => {
      this.update();
    });
    this.group.get('table').valueChanges
      .pipe(distinctUntilChanged())
      .subscribe(() => {
      this.update();
    })
  }

  update() {
    const tableId = this.group.get('table').value;
    forkJoin([
      this.commonService.getDimensionCache({table_id: tableId}),
      this.metaService.getTableInfo(tableId),
    ])
      .subscribe(([v, tableInfo]) => {
      const actorKey = v.find(i => i.actor_key && i.source_name === tableInfo.actor_columns[0])
      const x = this.distributionGroup.get('distribution_by.func').value;
      this.actorFields = actorKey ? [actorKey] : [];
      if (x === 'count_distinct') {
        this.distributionGroup.get('distribution_by.dim').setValue({...actorKey});
        this.distributionGroup.get('distribution_by.aggregator_title').setValue('count unique ' + (actorKey?.alias || ''));
        this.distributionGroup.get('actor_key_value').setValue(actorKey?.alias);
      } else {
        this.distributionGroup.get('distribution_by.dim').setValue(null);
        this.distributionGroup.get('distribution_by.aggregator_title').setValue('count event');
      }
    })
  }
}
