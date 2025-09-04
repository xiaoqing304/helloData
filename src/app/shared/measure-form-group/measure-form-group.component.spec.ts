import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { MeasureFormGroupComponent } from './measure-form-group.component';

describe('MeasureFormGroupComponent', () => {
  let component: MeasureFormGroupComponent;
  let fixture: ComponentFixture<MeasureFormGroupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ MeasureFormGroupComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(MeasureFormGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
