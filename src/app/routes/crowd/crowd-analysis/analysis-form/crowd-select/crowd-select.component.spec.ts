import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CrowdSelectComponent } from './crowd-select.component';

describe('CrowdSelectComponent', () => {
  let component: CrowdSelectComponent;
  let fixture: ComponentFixture<CrowdSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CrowdSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CrowdSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
