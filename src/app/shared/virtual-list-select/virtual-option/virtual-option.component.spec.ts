import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { VirtualOptionComponent } from './virtual-option.component';

describe('VirtualOptionComponent', () => {
  let component: VirtualOptionComponent;
  let fixture: ComponentFixture<VirtualOptionComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ VirtualOptionComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(VirtualOptionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
