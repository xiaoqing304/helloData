import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ChartStyleSettingComponent } from './chart-style-setting.component';

describe('ChartStyleSettingComponent', () => {
  let component: ChartStyleSettingComponent;
  let fixture: ComponentFixture<ChartStyleSettingComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ChartStyleSettingComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ChartStyleSettingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
