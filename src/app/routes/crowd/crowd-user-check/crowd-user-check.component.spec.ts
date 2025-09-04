import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CrowdUserCheckComponent } from './crowd-user-check.component';

describe('CrowdUserCheckComponent', () => {
  let component: CrowdUserCheckComponent;
  let fixture: ComponentFixture<CrowdUserCheckComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CrowdUserCheckComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CrowdUserCheckComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
