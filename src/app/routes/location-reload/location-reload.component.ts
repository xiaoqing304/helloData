import { Component, OnInit } from '@angular/core';
import {Router} from "@angular/router";
import {Location} from "@angular/common";

@Component({
  selector: 'app-location-reload',
  templateUrl: './location-reload.component.html',
  styleUrls: ['./location-reload.component.less']
})
export class LocationReloadComponent implements OnInit {

  constructor(
    private router: Router,
    private location: Location,
  ) { }

  ngOnInit(): void {
    this.location.back();
  }

}
