import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TableFieldsListComponent } from './table-fields-list.component';

describe('TableFieldsListComponent', () => {
  let component: TableFieldsListComponent;
  let fixture: ComponentFixture<TableFieldsListComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TableFieldsListComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TableFieldsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
