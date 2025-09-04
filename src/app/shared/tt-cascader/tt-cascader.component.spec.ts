import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TtCascaderComponent } from './tt-cascader.component';

describe('TtCascaderComponent', () => {
  let component: TtCascaderComponent;
  let fixture: ComponentFixture<TtCascaderComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TtCascaderComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TtCascaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
