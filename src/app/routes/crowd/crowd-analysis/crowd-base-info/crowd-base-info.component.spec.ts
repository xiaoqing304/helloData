import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CrowdBaseInfoComponent } from './crowd-base-info.component';

describe('CrowdBaseInfoComponent', () => {
  let component: CrowdBaseInfoComponent;
  let fixture: ComponentFixture<CrowdBaseInfoComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CrowdBaseInfoComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CrowdBaseInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
