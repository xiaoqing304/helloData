import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CommonContainerComponent } from './common-container.component';

describe('CommonContainerComponent', () => {
  let component: CommonContainerComponent;
  let fixture: ComponentFixture<CommonContainerComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CommonContainerComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CommonContainerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
