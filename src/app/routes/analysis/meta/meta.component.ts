import { Component, OnInit } from '@angular/core';
import { MetaService } from 'src/app/core/services/meta.service';
import {FormModalService} from "../../../shared/form-modal/form-modal.service";

@Component({
  selector: 'app-meta',
  templateUrl: './meta.component.html',
  styleUrls: ['./meta.component.css']
})
export class MetaComponent implements OnInit {

  filterBox = false;
  datasets = this.metaService.getTables();

  constructor(
    private metaService: MetaService
  ) { }

  ngOnInit() {
  }

}
