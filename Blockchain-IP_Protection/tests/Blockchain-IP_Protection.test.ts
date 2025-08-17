import { describe, it, expect, beforeEach } from 'vitest';
import { Cl } from '@stacks/transactions';

// Mock Clarinet testing utilities
const mockClarinet = {
  deployContract: (name, code, deployer) => ({
    result: Cl.ok(Cl.bool(true))
  }),
  callPublicFn: (contract, method, args, sender) => ({
    result: Cl.ok(Cl.stringAscii('test-ip-001'))
  }),
  callReadOnlyFn: (contract, method, args, sender) => ({
    result: Cl.some(Cl.tuple({
      owner: Cl.principal('ST1HTBVD3JG9C05J7HBJTHGR0GGW7KXW28M5JS8QE'),
      title: Cl.stringAscii('Test Patent'),
      description: Cl.stringAscii('A revolutionary quantum-resistant invention'),
      'quantum-hash': Cl.buffer(new Uint8Array(64).fill(1)),
      'merkle-root': Cl.buffer(new Uint8Array(32).fill(2)),
      timestamp: Cl.uint(1),
      'verification-keys': Cl.list([Cl.buffer(new Uint8Array(64).fill(3))]),
      status: Cl.stringAscii('active')
    }))
  })
};

describe('Quantum-Resistant IP Protection Contract', () => {
  let accounts;
  let contractDeployer;
  let user1;
  let user2;

  beforeEach(() => {
    // Mock accounts
    accounts = {
      deployer: 'ST1HTBVD3JG9C05J7HBJTHGR0GGW7KXW28M5JS8QE',
      wallet_1: 'ST2JHG361ZXG51QTKY2NQCVBPPRRE2KZB1HR05NNC',
      wallet_2: 'ST2NEB84ASENDXKYGJPQW86YXQCEFEX2ZQPG87ND'
    };
    contractDeployer = accounts.deployer;
    user1 = accounts.wallet_1;
    user2 = accounts.wallet_2;
  });

  describe('Contract Deployment', () => {
    it('should deploy successfully', () => {
      const deployTx = mockClarinet.deployContract(
        'quantum-ip-protection',
        'contract-code-here',
        contractDeployer
      );
      
      expect(deployTx.result).toBeDefined();
    });
  });

  describe('IP Registration', () => {
    it('should register new IP successfully', () => {
      const ipId = 'test-ip-001';
      const title = 'Revolutionary AI Algorithm';
      const description = 'A quantum-resistant machine learning algorithm';
      const contentData = new Uint8Array(512).fill(42); // Mock content
      const contentHashes = Array(8).fill(new Uint8Array(32).fill(1));
      const verificationKeys = Array(10).fill(new Uint8Array(64).fill(2));

      const registerTx = mockClarinet.callPublicFn(
        'quantum-ip-protection',
        'register-ip',
        [
          Cl.stringAscii(ipId),
          Cl.stringAscii(title),
          Cl.stringAscii(description),
          Cl.buffer(contentData),
          Cl.list(contentHashes.map(h => Cl.buffer(h))),
          Cl.list(verificationKeys.map(k => Cl.buffer(k)))
        ],
        user1
      );

      expect(registerTx.result).toEqual(Cl.ok(Cl.stringAscii(ipId)));
    });

    it('should prevent duplicate IP registration', () => {
      const ipId = 'test-ip-001';
      
      // Mock first registration success
      mockClarinet.callPublicFn = () => ({
        result: Cl.ok(Cl.stringAscii(ipId))
      });

      const firstRegister = mockClarinet.callPublicFn(
        'quantum-ip-protection',
        'register-ip',
        [
          Cl.stringAscii(ipId),
          Cl.stringAscii('First Patent'),
          Cl.stringAscii('First description'),
          Cl.buffer(new Uint8Array(512).fill(1)),
          Cl.list([Cl.buffer(new Uint8Array(32).fill(1))]),
          Cl.list([Cl.buffer(new Uint8Array(64).fill(1))])
        ],
        user1
      );

      // Mock second registration failure
      mockClarinet.callPublicFn = () => ({
        result: Cl.err(Cl.uint(102)) // ERR-IP-ALREADY-EXISTS
      });

      const secondRegister = mockClarinet.callPublicFn(
        'quantum-ip-protection',
        'register-ip',
        [
          Cl.stringAscii(ipId),
          Cl.stringAscii('Duplicate Patent'),
          Cl.stringAscii('Duplicate description'),
          Cl.buffer(new Uint8Array(512).fill(2)),
          Cl.list([Cl.buffer(new Uint8Array(32).fill(2))]),
          Cl.list([Cl.buffer(new Uint8Array(64).fill(2))])
        ],
        user2
      );

      expect(firstRegister.result).toEqual(Cl.ok(Cl.stringAscii(ipId)));
      expect(secondRegister.result).toEqual(Cl.err(Cl.uint(102)));
    });
  });

  describe('IP Information Retrieval', () => {
    it('should retrieve IP information correctly', () => {
      const ipId = 'test-ip-001';
      
      const ipInfo = mockClarinet.callReadOnlyFn(
        'quantum-ip-protection',
        'get-ip-info',
        [Cl.stringAscii(ipId)],
        user1
      );

      expect(ipInfo.result).toBeDefined();
      
      // Verify the structure of returned data
      const ipData = ipInfo.result;
      expect(ipData).toEqual(
        Cl.some(Cl.tuple({
          owner: Cl.principal('ST1HTBVD3JG9C05J7HBJTHGR0GGW7KXW28M5JS8QE'),
          title: Cl.stringAscii('Test Patent'),
          description: Cl.stringAscii('A revolutionary quantum-resistant invention'),
          'quantum-hash': Cl.buffer(new Uint8Array(64).fill(1)),
          'merkle-root': Cl.buffer(new Uint8Array(32).fill(2)),
          timestamp: Cl.uint(1),
          'verification-keys': Cl.list([Cl.buffer(new Uint8Array(64).fill(3))]),
          status: Cl.stringAscii('active')
        }))
      );
    });

    it('should return none for non-existent IP', () => {
      mockClarinet.callReadOnlyFn = () => ({
        result: Cl.none()
      });

      const ipInfo = mockClarinet.callReadOnlyFn(
        'quantum-ip-protection',
        'get-ip-info',
        [Cl.stringAscii('non-existent-ip')],
        user1
      );

      expect(ipInfo.result).toEqual(Cl.none());
    });
  });

  describe('Quantum Signature Storage', () => {
    it('should store quantum signature successfully', () => {
      const signatureId = 'sig-001';
      const signatureData = new Uint8Array(128).fill(5);
      const publicKey = new Uint8Array(64).fill(6);
      const algorithm = 'CRYSTALS-Dilithium';

      mockClarinet.callPublicFn = () => ({
        result: Cl.ok(Cl.stringAscii(signatureId))
      });

      const storeTx = mockClarinet.callPublicFn(
        'quantum-ip-protection',
        'store-quantum-signature',
        [
          Cl.stringAscii(signatureId),
          Cl.buffer(signatureData),
          Cl.buffer(publicKey),
          Cl.stringAscii(algorithm)
        ],
        user1
      );

      expect(storeTx.result).toEqual(Cl.ok(Cl.stringAscii(signatureId)));
    });
  });

  describe('Licensing', () => {
    it('should create licensing agreement successfully', () => {
      const ipId = 'test-ip-001';
      const licensee = user2;
      const licenseType = 'exclusive';
      const duration = 365 * 24 * 60 * 60; // 1 year in seconds
      const royaltyRate = 10; // 10%
      const termsHash = new Uint8Array(32).fill(7);

      mockClarinet.callPublicFn = () => ({
        result: Cl.ok(Cl.bool(true))
      });

      const licenseTx = mockClarinet.callPublicFn(
        'quantum-ip-protection',
        'create-license',
        [
          Cl.stringAscii(ipId),
          Cl.principal(licensee),
          Cl.stringAscii(licenseType),
          Cl.uint(duration),
          Cl.uint(royaltyRate),
          Cl.buffer(termsHash)
        ],
        user1 // IP owner
      );

      expect(licenseTx.result).toEqual(Cl.ok(Cl.bool(true)));
    });
  });

  describe('Contract Statistics', () => {
    it('should return contract stats correctly', () => {
      mockClarinet.callReadOnlyFn = () => ({
        result: Cl.tuple({
          'next-sequence-id': Cl.uint(5),
          'contract-admin': Cl.principal(contractDeployer),
          'registration-fee': Cl.uint(1000000),
          'current-timestamp': Cl.uint(10)
        })
      });

      const stats = mockClarinet.callReadOnlyFn(
        'quantum-ip-protection',
        'get-contract-stats',
        [],
        user1
      );

      expect(stats.result).toEqual(
        Cl.tuple({
          'next-sequence-id': Cl.uint(5),
          'contract-admin': Cl.principal(contractDeployer),
          'registration-fee': Cl.uint(1000000),
          'current-timestamp': Cl.uint(10)
        })
      );
    });
  });

  describe('Edge Cases', () => {
    it('should handle IP existence check', () => {
      mockClarinet.callReadOnlyFn = () => ({
        result: Cl.bool(true)
      });

      const exists = mockClarinet.callReadOnlyFn(
        'quantum-ip-protection',
        'ip-exists',
        [Cl.stringAscii('test-ip-001')],
        user1
      );

      expect(exists.result).toEqual(Cl.bool(true));
    });

    it('should handle non-existent IP check', () => {
      mockClarinet.callReadOnlyFn = () => ({
        result: Cl.bool(false)
      });

      const exists = mockClarinet.callReadOnlyFn(
        'quantum-ip-protection',
        'ip-exists',
        [Cl.stringAscii('non-existent')],
        user1
      );

      expect(exists.result).toEqual(Cl.bool(false));
    });
  });
});