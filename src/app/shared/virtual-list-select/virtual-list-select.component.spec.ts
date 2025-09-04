import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { VirtualListSelectComponent } from './virtual-list-select.component';

describe('VirtualListSelectComponent', () => {
  let component: VirtualListSelectComponent;
  let fixture: ComponentFixture<VirtualListSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ VirtualListSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(VirtualListSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
