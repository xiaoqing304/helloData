import { Component, OnInit } from '@angular/core';
import {ChartType, DataSource} from "../../../shared/tt-chart/chart";

@Component({
  selector: 'app-path',
  templateUrl: './path.component.html',
  styleUrls: ['./path.component.css']
})
export class PathComponent implements OnInit {

  type: ChartType = 'line'
  chartData: DataSource;
  constructor(
  ) { }

  ngOnInit() {

  }

  link() {
    const socket = new WebSocket('ws://' + location.host + '/thor/ws?cid=3');

// Connection opened
    socket.addEventListener('open', function (event) {
      socket.send('Hello Server!');
    });

// Listen for messages
    socket.addEventListener('message', function (event) {
      console.log('Message from server ', event.data);
    });
  }

}
