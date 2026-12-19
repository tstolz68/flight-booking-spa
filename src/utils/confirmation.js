// Leaves out look-alike characters (0/O, 1/I) so codes are easy to read aloud.
const CODE_CHARACTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

export function generateConfirmationCode(random = Math.random) {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CODE_CHARACTERS[Math.floor(random() * CODE_CHARACTERS.length)];
  }
  return code;
}
