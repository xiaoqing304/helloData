import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CrowdEventFlowComponent } from './crowd-event-flow.component';

describe('CrowdEventFlowComponent', () => {
  let component: CrowdEventFlowComponent;
  let fixture: ComponentFixture<CrowdEventFlowComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CrowdEventFlowComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CrowdEventFlowComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
