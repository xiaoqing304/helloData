import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { MetaDatasetComponent } from './meta-dataset.component';

describe('MetaDatasetComponent', () => {
  let component: MetaDatasetComponent;
  let fixture: ComponentFixture<MetaDatasetComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ MetaDatasetComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(MetaDatasetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
