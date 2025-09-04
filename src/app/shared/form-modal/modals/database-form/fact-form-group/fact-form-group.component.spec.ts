import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FactFormGroupComponent } from './fact-form-group.component';

describe('FactFormGroupComponent', () => {
  let component: FactFormGroupComponent;
  let fixture: ComponentFixture<FactFormGroupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FactFormGroupComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FactFormGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
