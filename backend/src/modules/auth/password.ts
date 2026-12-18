import { randomBytes } from 'node:crypto';

import argon2 from 'argon2';

const hashOptions = {
  type: argon2.argon2id as 2,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

export const hashPassword = (password: string): Promise<string> => argon2.hash(password, hashOptions);

export const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
};

let dummyHashPromise: Promise<string> | undefined;

const getDummyHash = (): Promise<string> => {
  dummyHashPromise ??= hashPassword(randomBytes(32).toString('hex'));
  return dummyHashPromise;
};

export const verifyPasswordAgainstDummy = async (password: string): Promise<boolean> =>
  verifyPassword(password, await getDummyHash());
