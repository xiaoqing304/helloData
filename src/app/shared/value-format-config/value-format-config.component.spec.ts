import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { ValueFormatConfigComponent } from './value-format-config.component';

describe('ValueFormatConfigComponent', () => {
  let component: ValueFormatConfigComponent;
  let fixture: ComponentFixture<ValueFormatConfigComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ValueFormatConfigComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ValueFormatConfigComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
