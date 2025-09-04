import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TableCategoriesListComponent } from './table-categories-list.component';

describe('TableCategoriesListComponent', () => {
  let component: TableCategoriesListComponent;
  let fixture: ComponentFixture<TableCategoriesListComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TableCategoriesListComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TableCategoriesListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
