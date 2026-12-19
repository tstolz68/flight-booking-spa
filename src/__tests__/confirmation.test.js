import { CODE_LENGTH, generateConfirmationCode } from '../utils/confirmation.js';

describe('generateConfirmationCode', () => {
  it('creates a six-character code without look-alike characters', () => {
    const code = generateConfirmationCode();
    expect(code).toHaveLength(CODE_LENGTH);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]+$/);
  });

  it('uses the random source it is given', () => {
    expect(generateConfirmationCode(() => 0)).toBe('AAAAAA');
  });
});
