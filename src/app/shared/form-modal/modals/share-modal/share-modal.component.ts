import {Component, Input, OnInit} from '@angular/core';
import {ClipboardService} from "ngx-clipboard";
import {TtI18nBase} from "../../../i18n/tt-i18n.base";
import {I18nService} from "../../../../core/services/i18n.service";

@Component({
  selector: 'app-share-modal',
  templateUrl: './share-modal.component.html',
  styleUrls: ['./share-modal.component.css']
})
export class ShareModalComponent extends TtI18nBase implements OnInit {

  @Input() shareUrl: string;

  constructor(
    private clipboardService: ClipboardService,
    protected i18nService: I18nService
  ) {
    super(i18nService)
  }

  ngOnInit(): void {
  }

  copyToClipboard() {
    this.clipboardService.copyFromContent(
      this.shareUrl
    );
  }
}
