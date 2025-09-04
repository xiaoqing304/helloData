import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { PathSettingComponent } from './path-setting.component';

describe('PathSettingComponent', () => {
  let component: PathSettingComponent;
  let fixture: ComponentFixture<PathSettingComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ PathSettingComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PathSettingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
