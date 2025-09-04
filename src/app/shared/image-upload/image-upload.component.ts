import {ChangeDetectorRef, Component, forwardRef, OnDestroy, OnInit, ViewChild} from '@angular/core';
import PasteImage from "../utils/pasteImage";
import {loadImageFile} from "../utils/pasteImage";
import {NzMessageService, NzModalService, NzUploadComponent} from "ng-zorro-antd";
import {NzUploadFile, UploadFile} from "ng-zorro-antd/upload";
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from "@angular/forms";
import {fixImgUrl} from "../utils/dictionary";

let id = 0;
const comps = new Set();
export interface ImageFile extends File {
  uid: string;
  url?: string;
  status: NzUploadFile['status']
}

@Component({
  selector: 'app-image-upload',
  templateUrl: './image-upload.component.html',
  styleUrls: ['./image-upload.component.less'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ImageUploadComponent),
      multi: true
    }
  ]
})
export class ImageUploadComponent implements OnInit, OnDestroy, ControlValueAccessor {

  value: (string|ImageFile)[] = [];
  id = id++;
  imgFileList: ImageFile[] = []
  pasteImage = new PasteImage();
  loadedFile = new WeakMap<ImageFile, Promise<File>>()

  @ViewChild(NzUploadComponent, {static: false}) uploadComp: NzUploadComponent

  get isDiff(){
    return location.href.includes('user-track-version')
  }

  constructor(
    private cdr: ChangeDetectorRef,
    private modal: NzModalService,
    private messageService: NzMessageService
  ) {
    comps.add(this.id);
    this.pasteImage.on('paste-image', this.pasteImageHandler)
  }
  onChange = (value: (string|ImageFile)[]) => {}
  onTouched = () => {}

  writeValue(value: (string|ImageFile)[]): void {
    this.value = value;
    this.fixValues();
  }

  registerOnChange(fn: (value: (string|ImageFile)[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  ngOnInit(): void {
  }
  ngOnDestroy() {
    comps.delete(this.id);
    this.pasteImage.off('paste-image', this.pasteImageHandler)
    this.pasteImage.destroy();
  }

  pasteImageHandler = (img) => {
    if (this.id !== Array.from(comps).pop()){
      return
    }
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(img)
    const ev = new DragEvent('drop', {dataTransfer});
    this.uploadComp.uploadComp.onFileDrop(ev);
  }

  ArrayBufferToBase64(buffer: ArrayBuffer) {
    //第一步，将ArrayBuffer转为二进制字符串
    var binary = '';
    var bytes = new Uint8Array(buffer);
    for (var len = bytes.byteLength, i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    //将二进制字符串转为base64字符串
    return window.btoa(binary);
  }

  fixValues() {
    let target:any = this.value;
    this.imgFileList = ((typeof(target) === 'string' ? target.split(',') : target) || []).map(v => {
      if (!v) {
        return v as null;
      }
      if (typeof v === "string") {
        const exist = this.imgFileList.find(i => i.uid === v)
        if (exist) {
          return exist;
        } else {
          const newImg = new File([], v) as ImageFile;
          newImg.uid = v;
          newImg.url = v;
          this.loadedFile.set(newImg, loadImageFile(fixImgUrl(v)).then((file) => {
            const imgFile = file as ImageFile;
            imgFile.url = imgFile.uid = v;
            const idx = this.imgFileList.indexOf(newImg);
            if (idx >= 0) {
              this.imgFileList[idx] = imgFile;
            }
            return imgFile
          }))
          return newImg;
        }
      } else {
        return v as ImageFile
      }
    }).filter(v => v);
  }

  beforeUpload = (file: ImageFile, fileList: ImageFile[]) => {
    console.log(file, fileList);
    if (!(file.type.includes('jpeg') || file.type.includes('png'))) {
      this.messageService.error('图片格式错误，只能选择jpeg或者png格式图片')
      return false
    }
    for (const item of fileList) {
      if (!this.imgFileList.some(i => i.uid === item.uid)) {
        this.imgFileList.push(item)
        item.arrayBuffer().then(data => {
          item.url = "data:image/png;base64," + this.ArrayBufferToBase64(data)
          item.status = 'done'
          this.cdr.detectChanges();
        })
      }
    }
    this.valueChange();
    return false
  };


  removeImage = (item) => {
    const index = this.imgFileList.findIndex(image => image.uid === item.uid)
    this.modal.confirm({
      nzTitle: '删除图片',
      nzContent: '确认删除该图片吗？',
      nzOnOk: () => {
        this.imgFileList.splice(index, 1);
        this.valueChange();
      }
    })
  }

  valueChange() {
    const imgs = this.imgFileList.map(i => this.value.includes(i.uid) ? i.uid : i)
    console.log(this.imgFileList);
    this.onChange(imgs);
  }

}
