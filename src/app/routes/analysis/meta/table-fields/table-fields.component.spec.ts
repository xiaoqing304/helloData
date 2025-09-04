import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TableFieldsComponent } from './table-fields.component';

describe('TableFieldsComponent', () => {
  let component: TableFieldsComponent;
  let fixture: ComponentFixture<TableFieldsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TableFieldsComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TableFieldsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
