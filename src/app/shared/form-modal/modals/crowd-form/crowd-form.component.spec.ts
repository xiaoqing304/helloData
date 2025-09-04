import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CrowdFormComponent } from './crowd-form.component';

describe('CrowdFormComponent', () => {
  let component: CrowdFormComponent;
  let fixture: ComponentFixture<CrowdFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CrowdFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CrowdFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
