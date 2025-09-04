import { TestBed } from '@angular/core/testing';

import { GuideTipService } from './guide-tip.service';

describe('GuideTipService', () => {
  beforeEach(() => TestBed.configureTestingModule({}));

  it('should be created', () => {
    const service: GuideTipService = TestBed.get(GuideTipService);
    expect(service).toBeTruthy();
  });
});
