import {I18nService} from "../../core/services/i18n.service";

export abstract class TtI18nBase {

  protected constructor(
    protected i18nService: I18nService
  ) {
  }

  i18nText(key: string, ...variable) {
    return this.i18nService.getText(key, ...variable);
  }
}
