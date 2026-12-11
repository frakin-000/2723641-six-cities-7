import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const PASSWORD_SETTINGS = {
  algorithm: 'scrypt',
  keyLength: 64,
  saltLength: 16,
  hexCharsPerByte: 2,
} as const;
const PASSWORD_PATTERN = new RegExp(
  `^${PASSWORD_SETTINGS.algorithm}:[a-f0-9]{${PASSWORD_SETTINGS.saltLength * PASSWORD_SETTINGS.hexCharsPerByte}}:[a-f0-9]{${PASSWORD_SETTINGS.keyLength * PASSWORD_SETTINGS.hexCharsPerByte}}$`,
);

function deriveKey(
  password: string,
  salt: string,
  keyLength: number,
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, keyLength, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(key);
    });
  });
}

export async function hashPassword(
  password: string,
  applicationSalt: string,
): Promise<string> {
  const salt = randomBytes(PASSWORD_SETTINGS.saltLength).toString('hex');

  const hash = await deriveKey(
    password,
    `${applicationSalt}:${salt}`,
    PASSWORD_SETTINGS.keyLength,
  );

  return `${PASSWORD_SETTINGS.algorithm}:${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  storedPassword: string,
  applicationSalt: string,
): Promise<boolean> {
  if (!PASSWORD_PATTERN.test(storedPassword)) {
    return false;
  }

  const [, salt, hash] = storedPassword.split(':');

  const actualHash = await deriveKey(
    password,
    `${applicationSalt}:${salt}`,
    PASSWORD_SETTINGS.keyLength,
  );

  return timingSafeEqual(Buffer.from(hash, 'hex'), actualHash);
}
