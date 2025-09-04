import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DimsCascaderComponent } from './dims-cascader.component';

describe('DimsCascaderComponent', () => {
  let component: DimsCascaderComponent;
  let fixture: ComponentFixture<DimsCascaderComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DimsCascaderComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DimsCascaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
