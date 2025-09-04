import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DragSortListComponent } from './drag-sort-list.component';

describe('DragSortListComponent', () => {
  let component: DragSortListComponent;
  let fixture: ComponentFixture<DragSortListComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DragSortListComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DragSortListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
