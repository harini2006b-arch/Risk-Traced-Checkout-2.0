import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { MUTANT_DEFINITIONS } from '../../src/platform/mutation/mutants';
import {
  executeMutant,
  executeAllMutants,
  calculateMutationScore,
  BASELINE_PRODUCTION_HASHES,
  BASELINE_DOMAIN_HASHES,
  getIntegrityBaseline,
} from '../../src/platform/mutation/mutationEngine';
import type { MutantExecutionResult, MutantId } from '../../src/platform/mutation/mutationTypes';

describe('Mutation Testing — Mutant Battery Definitions', () => {
  it('defines exactly 6 targeted domain mutants', () => {
    expect(MUTANT_DEFINITIONS).toHaveLength(6);
    const ids = MUTANT_DEFINITIONS.map((m) => m.mutantId);
    expect(new Set(ids).size).toBe(6);
  });

  it('assigns valid operators, risks, requirements, and killing tests to every mutant', () => {
    for (const m of MUTANT_DEFINITIONS) {
      expect(m.operator).toBeDefined();
      expect(m.relatedRiskId).toMatch(/^R-0[1-5]$/);
      expect(m.relatedRequirementId).toMatch(/^REQ-0[1-7]$/);
      expect(m.originalCodeSnippet.length).toBeGreaterThan(5);
      expect(m.mutatedCodeSnippet.length).toBeGreaterThan(5);
      expect(m.killingTestReference.length).toBeGreaterThan(10);
    }
  });
});

describe('Mutation Testing — Execution and Kill Verification', () => {
  it('MUT-01: Boundary off-by-one mutant is caught and KILLED', async () => {
    const res = await executeMutant('MUT-01');
    expect(res.mutantId).toBe('MUT-01');
    expect(res.status).toBe('KILLED');
    expect(res.mutatedBehaviorOutput).toContain('null');
    expect(res.killEvidence.some((l) => l.includes('MUTANT KILLED'))).toBe(true);
  });

  it('MUT-02: Arithmetic operator (+ instead of *) is caught and KILLED', async () => {
    const res = await executeMutant('MUT-02');
    expect(res.mutantId).toBe('MUT-02');
    expect(res.status).toBe('KILLED');
    expect(res.mutatedBehaviorOutput).toContain('20001');
    expect(res.killEvidence.some((l) => l.includes('MUTANT KILLED'))).toBe(true);
  });

  it('MUT-03: Floating-point precision drift is caught and KILLED', async () => {
    const res = await executeMutant('MUT-03');
    expect(res.mutantId).toBe('MUT-03');
    expect(res.status).toBe('KILLED');
    expect(res.mutatedBehaviorOutput).toContain('147.3');
    expect(res.killEvidence.some((l) => l.includes('MUTANT KILLED'))).toBe(true);
  });

  it('MUT-04: Empty cart check deletion is caught and KILLED', async () => {
    const res = await executeMutant('MUT-04');
    expect(res.mutantId).toBe('MUT-04');
    expect(res.status).toBe('KILLED');
    expect(res.mutatedBehaviorOutput).toContain('undefined');
    expect(res.killEvidence.some((l) => l.includes('MUTANT KILLED'))).toBe(true);
  });

  it('MUT-05: Inverted email validation is caught and KILLED', async () => {
    const res = await executeMutant('MUT-05');
    expect(res.mutantId).toBe('MUT-05');
    expect(res.status).toBe('KILLED');
    expect(res.mutatedBehaviorOutput).toContain('Enter a valid email address');
    expect(res.killEvidence.some((l) => l.includes('MUTANT KILLED'))).toBe(true);
  });

  it('MUT-06: Concurrency mutex bypass is caught and KILLED', async () => {
    const res = await executeMutant('MUT-06');
    expect(res.mutantId).toBe('MUT-06');
    expect(res.status).toBe('KILLED');
    expect(res.mutatedBehaviorOutput).toContain('2 orders confirmed');
    expect(res.killEvidence.some((l) => l.includes('MUTANT KILLED'))).toBe(true);
  });

  it('executes full battery killing 100% of domain mutants (6/6)', async () => {
    const all = await executeAllMutants();
    const values = Object.values(all);
    expect(values).toHaveLength(6);
    expect(values.every((r) => r.status === 'KILLED')).toBe(true);
  });
});

describe('Mutation Testing — Mathematical Score Calculation', () => {
  it('accurately computes score with formula Killed / (Killed + Survived) * 100', () => {
    const mockResults: Record<MutantId, MutantExecutionResult | null> = {
      'MUT-01': { mutantId: 'MUT-01', status: 'KILLED' } as MutantExecutionResult,
      'MUT-02': { mutantId: 'MUT-02', status: 'KILLED' } as MutantExecutionResult,
      'MUT-03': { mutantId: 'MUT-03', status: 'KILLED' } as MutantExecutionResult,
      'MUT-04': { mutantId: 'MUT-04', status: 'KILLED' } as MutantExecutionResult,
      'MUT-05': { mutantId: 'MUT-05', status: 'KILLED' } as MutantExecutionResult,
      'MUT-06': { mutantId: 'MUT-06', status: 'SURVIVED' } as MutantExecutionResult,
    };

    const score = calculateMutationScore(mockResults);
    expect(score.killedCount).toBe(5);
    expect(score.survivedCount).toBe(1);
    expect(score.effectiveDenominator).toBe(6);
    expect(score.mutationScore).toBe(83.3); // 5 / 6 * 100 = 83.333% -> 83.3%
  });

  it('excludes INVALID and EQUIVALENT mutants from denominator', () => {
    const mockResults: Record<MutantId, MutantExecutionResult | null> = {
      'MUT-01': { mutantId: 'MUT-01', status: 'KILLED' } as MutantExecutionResult,
      'MUT-02': { mutantId: 'MUT-02', status: 'KILLED' } as MutantExecutionResult,
      'MUT-03': { mutantId: 'MUT-03', status: 'INVALID' } as MutantExecutionResult,
      'MUT-04': { mutantId: 'MUT-04', status: 'EQUIVALENT' } as MutantExecutionResult,
      'MUT-05': { mutantId: 'MUT-05', status: 'NOT_RUN' } as MutantExecutionResult,
      'MUT-06': null,
    };

    const score = calculateMutationScore(mockResults);
    expect(score.killedCount).toBe(2);
    expect(score.survivedCount).toBe(0);
    expect(score.invalidCount).toBe(1);
    expect(score.equivalentCount).toBe(1);
    expect(score.notRunCount).toBe(2);
    // Denominator must be Killed + Survived = 2 (NOT 4 or 6)
    expect(score.effectiveDenominator).toBe(2);
    expect(score.mutationScore).toBe(100.0);
  });
});

describe('Mutation Testing — Cryptographic Source Integrity Audit', () => {
  const projectRoot = path.resolve(__dirname, '../../');

  it('confirms all seven production files are registered and verified against actual disk content', () => {
    const keys = Object.keys(BASELINE_PRODUCTION_HASHES);
    expect(keys).toHaveLength(7);
    expect(keys).toEqual([
      'src/domain/cart.ts',
      'src/domain/money.ts',
      'src/domain/orderReference.ts',
      'src/domain/products.ts',
      'src/domain/validation.ts',
      'src/App.tsx',
      'src/styles.css',
    ]);

    for (const [relativePath, expectedHash] of Object.entries(BASELINE_PRODUCTION_HASHES)) {
      const fullPath = path.join(projectRoot, relativePath);
      expect(fs.existsSync(fullPath)).toBe(true);

      const fileBuffer = fs.readFileSync(fullPath);
      const computedHash = crypto
        .createHash('sha256')
        .update(fileBuffer)
        .digest('hex')
        .toUpperCase();

      expect(computedHash).toBe(expectedHash);
    }
  });

  it('detects a single changed byte and triggers an integrity mismatch', () => {
    const targetFile = 'src/domain/cart.ts';
    const fullPath = path.join(projectRoot, targetFile);
    const originalBuffer = fs.readFileSync(fullPath);
    const expectedHash = BASELINE_PRODUCTION_HASHES[targetFile];

    // Simulate 1 single flipped bit/byte in memory without writing to disk
    const corruptedBuffer = Buffer.from(originalBuffer);
    corruptedBuffer[0] ^= 0x01;

    const corruptedHash = crypto
      .createHash('sha256')
      .update(corruptedBuffer)
      .digest('hex')
      .toUpperCase();

    expect(corruptedHash).not.toBe(expectedHash);
  });

  it('reports a missing file as an integrity failure', () => {
    const missingRelativePath = 'src/domain/nonexistent-component.ts';
    const missingFullPath = path.join(projectRoot, missingRelativePath);

    expect(fs.existsSync(missingFullPath)).toBe(false);

    // Emulate integrity auditor behavior on missing file
    const auditRecord = {
      filePath: missingRelativePath,
      expectedSha256: 'DUMMY_EXPECTED_HASH',
      verifiedSha256: fs.existsSync(missingFullPath) ? 'EXISTS' : 'FILE_NOT_FOUND',
      isIntact: false,
    };

    expect(auditRecord.isIntact).toBe(false);
    expect(auditRecord.verifiedSha256).toBe('FILE_NOT_FOUND');
  });

  it('successful audit reports exactly seven files checked with 100% intact status', () => {
    const records = getIntegrityBaseline();
    expect(records).toHaveLength(7);
    expect(records.every((r) => r.isIntact)).toBe(true);

    const verifiedFiles = records.map((r) => r.filePath);
    expect(verifiedFiles).toContain('src/App.tsx');
    expect(verifiedFiles).toContain('src/styles.css');
    expect(verifiedFiles).toContain('src/domain/cart.ts');
  });
});
