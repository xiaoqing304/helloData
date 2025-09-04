import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TableFieldFormComponent } from './table-field-form.component';

describe('TableFieldFormComponent', () => {
  let component: TableFieldFormComponent;
  let fixture: ComponentFixture<TableFieldFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TableFieldFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TableFieldFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
