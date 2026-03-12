import { TestBed } from '@angular/core/testing';

import { PenpotBridgeService } from './penpot-bridge-service';

describe('PenpotBridgeService', () => {
  let service: PenpotBridgeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PenpotBridgeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
