import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CrowdFilterGroupComponent } from './crowd-filter-group.component';

describe('CrowdFilterGroupComponent', () => {
  let component: CrowdFilterGroupComponent;
  let fixture: ComponentFixture<CrowdFilterGroupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CrowdFilterGroupComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CrowdFilterGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
