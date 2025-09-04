import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { TabTitleEditComponent } from './tab-title-edit.component';

describe('TabTitleEditComponent', () => {
  let component: TabTitleEditComponent;
  let fixture: ComponentFixture<TabTitleEditComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TabTitleEditComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TabTitleEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
