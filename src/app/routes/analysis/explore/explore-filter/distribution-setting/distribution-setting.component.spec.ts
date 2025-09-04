import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DistributionSettingComponent } from './distribution-setting.component';

describe('DistributionSettingComponent', () => {
  let component: DistributionSettingComponent;
  let fixture: ComponentFixture<DistributionSettingComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DistributionSettingComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DistributionSettingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
