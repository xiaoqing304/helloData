import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DragTabComponent } from './drag-tab.component';

describe('DragTabComponent', () => {
  let component: DragTabComponent;
  let fixture: ComponentFixture<DragTabComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DragTabComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DragTabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
