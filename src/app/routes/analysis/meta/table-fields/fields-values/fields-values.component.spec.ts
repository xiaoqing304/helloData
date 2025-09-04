import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FieldsValuesComponent } from './fields-values.component';

describe('FieldsValuesComponent', () => {
  let component: FieldsValuesComponent;
  let fixture: ComponentFixture<FieldsValuesComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FieldsValuesComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FieldsValuesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
