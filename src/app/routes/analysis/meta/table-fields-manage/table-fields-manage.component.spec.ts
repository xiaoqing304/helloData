import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TableFieldsManageComponent } from './table-fields-manage.component';

describe('TableFieldsManageComponent', () => {
  let component: TableFieldsManageComponent;
  let fixture: ComponentFixture<TableFieldsManageComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TableFieldsManageComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TableFieldsManageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
