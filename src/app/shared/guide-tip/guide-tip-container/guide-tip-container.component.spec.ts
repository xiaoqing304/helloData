import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { GuideTipContainerComponent } from './guide-tip-container.component';

describe('GuideTipContainerComponent', () => {
  let component: GuideTipContainerComponent;
  let fixture: ComponentFixture<GuideTipContainerComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ GuideTipContainerComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(GuideTipContainerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
