import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CrowdAnalysisComponent } from './crowd-analysis.component';

describe('CrowdAnalysisComponent', () => {
  let component: CrowdAnalysisComponent;
  let fixture: ComponentFixture<CrowdAnalysisComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CrowdAnalysisComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CrowdAnalysisComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
