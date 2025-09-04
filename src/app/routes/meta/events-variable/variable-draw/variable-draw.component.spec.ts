import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { VariableDrawComponent } from './variable-draw.component';

describe('VariableDrawComponent', () => {
  let component: VariableDrawComponent;
  let fixture: ComponentFixture<VariableDrawComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ VariableDrawComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(VariableDrawComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
