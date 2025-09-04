import {AfterViewInit, Component, ElementRef, Input, OnChanges, OnInit, SimpleChanges, ViewChild} from '@angular/core';
import QRCode from 'qrcode'

@Component({
  selector: 'app-qr-code',
  templateUrl: './qr-code.component.html',
  styleUrls: ['./qr-code.component.less']
})
export class QrCodeComponent implements AfterViewInit, OnChanges {

  @Input() size = 300;
  @Input() text: string;
  @ViewChild('cvs', {static: false}) cvsRef: ElementRef<HTMLCanvasElement>;
  constructor() { }

 ngAfterViewInit() {
    this.createQRCode();
 }

 ngOnChanges(changes: SimpleChanges) {
    if (changes.hasOwnProperty('text')) {
      this.createQRCode();
    }
 }

  createQRCode() {
    if (!this.cvsRef?.nativeElement) {
      return;
    }

    QRCode.toCanvas(this.cvsRef.nativeElement, this.text, {width: this.size, margin: 0}).then(res => {
      console.log(res)
    }).catch(err => {
      console.log(err)
    })
  }

}
