import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PreviewFilterSelectComponent } from './preview-filter-select.component';

describe('PreviewFilterSelectComponent', () => {
  let component: PreviewFilterSelectComponent;
  let fixture: ComponentFixture<PreviewFilterSelectComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PreviewFilterSelectComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PreviewFilterSelectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
