import {AfterViewInit, Component, ElementRef, Input, OnInit, ViewChild} from '@angular/core';

@Component({
  selector: 'app-prevent-offscreen',
  templateUrl: './prevent-offscreen.component.html',
  styleUrls: ['./prevent-offscreen.component.less']
})
export class PreventOffscreenComponent implements AfterViewInit {

  private playing = true;
  @Input() set open(v: boolean) {
    if (this.playing !== v) {
      this.playing = v;
      this.updateStatus();
    }
  }

  @ViewChild('videoElement', {static: false}) videoElement: ElementRef<HTMLVideoElement>
  constructor() { }

  ngAfterViewInit(): void {
    this.updateStatus();
  }

  updateStatus() {
    if (this.playing) {
      this.play()
    } else {
      this.pause()
    }
  }

  private play() {
    this.videoElement?.nativeElement?.play();
  }

  private pause() {
    this.videoElement?.nativeElement?.pause();
  }

}
