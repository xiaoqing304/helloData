import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CrowdCreateByFileComponent } from './crowd-create-by-file.component';

describe('CrowdCreateByFileComponent', () => {
  let component: CrowdCreateByFileComponent;
  let fixture: ComponentFixture<CrowdCreateByFileComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CrowdCreateByFileComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CrowdCreateByFileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
