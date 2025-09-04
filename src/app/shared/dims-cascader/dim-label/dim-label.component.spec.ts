import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { DimLabelComponent } from './dim-label.component';

describe('DimLabelComponent', () => {
  let component: DimLabelComponent;
  let fixture: ComponentFixture<DimLabelComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DimLabelComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DimLabelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
