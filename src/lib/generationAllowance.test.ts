import { expect, test } from 'vitest';
import { generationAllowance } from './generationAllowance';

test('each verified top-up adds three generations to the free allowance', () => {
  expect(generationAllowance(1, 1)).toEqual({ purchased: 3, total: 4, used: 1, remaining: 3 });
  expect(generationAllowance(2, 1).remaining).toBe(6);
});

test('already generated reports remain deducted after top-up', () => {
  expect(generationAllowance(1, 3)).toEqual({ purchased: 3, total: 4, used: 3, remaining: 1 });
});

test('restoring one legacy deduction leaves two after the paid report', () => {
  expect(generationAllowance(1, 2).remaining).toBe(2);
});

test('an exhausted free allowance cannot display negative generations', () => {
  expect(generationAllowance(0, 2).remaining).toBe(0);
});