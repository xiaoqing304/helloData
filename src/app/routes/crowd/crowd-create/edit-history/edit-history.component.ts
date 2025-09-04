import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {CrowdService} from "../../../../core/services/crowd.service";
import {CrowdHistory} from "../../../../interface/crowd";

@Component({
  selector: 'app-edit-history',
  templateUrl: './edit-history.component.html',
  styleUrls: ['./edit-history.component.less']
})
export class EditHistoryComponent implements OnInit {

  list: CrowdHistory[] = [];
  loading = true;
  @Input() selected: CrowdHistory;
  @Input() id: number;
  @Output() onSelect = new EventEmitter();
  constructor(
    private crowdService: CrowdService,
  ) { }

  ngOnInit(): void {
    this.getEditHistoryList();
  }

  getEditHistoryList() {
    this.loading = true;
    this.crowdService.getEditHistory(this.id).subscribe(v => {
      this.list = v;
      this.loading = false;
    }, error => {
      this.list = [];
      this.loading = false
    })
  }

  clickHandler(item: CrowdHistory) {
    if (!item.detail) return;
    this.onSelect.emit(item);
  }

  equal(a: CrowdHistory, b: CrowdHistory) {
    return a && b && a.timestamp === b.timestamp && a.operator === b.operator
  }
}
