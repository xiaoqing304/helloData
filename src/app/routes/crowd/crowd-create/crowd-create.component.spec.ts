import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CrowdCreateComponent } from './crowd-create.component';

describe('CrowdCreateComponent', () => {
  let component: CrowdCreateComponent;
  let fixture: ComponentFixture<CrowdCreateComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CrowdCreateComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CrowdCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
