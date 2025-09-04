import { TestBed } from '@angular/core/testing';

import { AlarmModalService } from './alarm-modal.service';

describe('AlarmModalService', () => {
  beforeEach(() => TestBed.configureTestingModule({}));

  it('should be created', () => {
    const service: AlarmModalService = TestBed.get(AlarmModalService);
    expect(service).toBeTruthy();
  });
});
