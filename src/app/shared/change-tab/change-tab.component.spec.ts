import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ChangeTabComponent } from './change-tab.component';

describe('ChangeTabComponent', () => {
  let component: ChangeTabComponent;
  let fixture: ComponentFixture<ChangeTabComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ChangeTabComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ChangeTabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
