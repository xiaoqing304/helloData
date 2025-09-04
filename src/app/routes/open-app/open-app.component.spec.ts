import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { OpenAppComponent } from './open-app.component';

describe('OpenAppComponent', () => {
  let component: OpenAppComponent;
  let fixture: ComponentFixture<OpenAppComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ OpenAppComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(OpenAppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
