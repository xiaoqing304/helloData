import { BrowserModule } from '@angular/platform-browser';
import {
  NgModule,
  LOCALE_ID
} from '@angular/core';
import {BrowserAnimationsModule} from '@angular/platform-browser/animations';
import { DragDropModule } from '@angular/cdk/drag-drop';

import { AppComponent } from './app.component';
import { CoreModule } from './core/core.module';
import { LayoutModule } from './layout/layout.module';
import { RoutesModule } from './routes/routes.module';
import { SharedModule } from './shared/shared.module';

import { default as ngLang } from '@angular/common/locales/zh';
import {NZ_I18N, zh_CN as zorroLang} from 'ng-zorro-antd';
import { registerLocaleData } from '@angular/common';
import {
  HttpClientModule,
  HTTP_INTERCEPTORS
} from '@angular/common/http';
import { DefaultIntercepter } from './core/net/default.interceptor';
import { ClipboardModule } from 'ngx-clipboard';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatNativeDateModule } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { FormModalModule } from "./shared/form-modal/form-modal.module";
import {RouteReuseStrategy} from "@angular/router";
import {AppReuseStrategy} from "./routeReuseStrategy";
import {IconsProviderModule} from "./icons-provider.module";

const LANG = {
  abbr: 'zh',
  ng: ngLang,
  zorro: zorroLang,
};

registerLocaleData(LANG.ng, LANG.abbr);

const LANG_PROVIDES = [
  { provide: LOCALE_ID, useValue: LANG.abbr },
  { provide: NZ_I18N, useValue: LANG.zorro },
];

@NgModule({
  declarations: [
    AppComponent,
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    CoreModule,
    LayoutModule,
    RoutesModule,
    IconsProviderModule,
    SharedModule,
    FormModalModule,
    DragDropModule,
    ClipboardModule,
    MatFormFieldModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatInputModule
  ],
  providers: [
    ...LANG_PROVIDES,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: DefaultIntercepter,
      multi: true
    },
    {
      provide: RouteReuseStrategy,
      useClass: AppReuseStrategy
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {
  constructor() {
    const token = new URLSearchParams(location.search).get('token')
    console.log(token);
    if (token) {
      localStorage.setItem('token', token)
    }
  }
}
