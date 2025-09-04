import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DimDailyFormGroupComponent } from './dim-daily-form-group.component';

describe('DimDailyFormGroupComponent', () => {
  let component: DimDailyFormGroupComponent;
  let fixture: ComponentFixture<DimDailyFormGroupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DimDailyFormGroupComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DimDailyFormGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
