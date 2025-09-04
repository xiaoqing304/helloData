import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { CurrentAppInfoComponent } from './current-app-info.component';

describe('CurrentAppInfoComponent', () => {
  let component: CurrentAppInfoComponent;
  let fixture: ComponentFixture<CurrentAppInfoComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CurrentAppInfoComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CurrentAppInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
