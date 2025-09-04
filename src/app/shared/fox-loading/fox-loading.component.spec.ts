import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { FoxLoadingComponent } from './fox-loading.component';

describe('FoxLoadingComponent', () => {
  let component: FoxLoadingComponent;
  let fixture: ComponentFixture<FoxLoadingComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ FoxLoadingComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FoxLoadingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
