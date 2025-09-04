import {Component, Input, OnInit} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {CrowdService} from "../../../../core/services/crowd.service";
import {CrowdListItemModel} from "../../../../interface/crowd";
import {validateForm} from "../../../../shared/utils/form";
import {mergeMap} from "rxjs/operators";
import {of, throwError} from "rxjs";

@Component({
  selector: 'app-create-examination',
  templateUrl: './create-examination.component.html',
  styleUrls: ['./create-examination.component.css']
})
export class CreateExaminationComponent implements OnInit {

  form: FormGroup;
  @Input() crowd: CrowdListItemModel;
  constructor(
    private fb: FormBuilder,
    private crowdService: CrowdService
  ) { }

  ngOnInit(): void {
    this.createForm();
  }

  createForm() {
    this.form = this.fb.group({
      comment: ['', Validators.required],
      crowd_id: [this.crowd.id, Validators.required],
      jira_link: ['', this.jiraLinkValidator],
    })
  }

  submit() {
    return validateForm(this.form)
      .pipe(mergeMap(v => v ? of(v) : throwError(v)))
      .pipe(mergeMap(v => this.crowdService.createExamination(this.form.getRawValue())))
  }

  private jiraLinkValidator = (control: FormControl) =>
    (control.value as string)?.toLowerCase()?.startsWith('https://teambition.wemomo.com/') ? null : {error: true}

}
