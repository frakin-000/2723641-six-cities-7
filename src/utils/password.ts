import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 64;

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
  const salt = randomBytes(16).toString('hex');

  const hash = await deriveKey(
    password,
    `${applicationSalt}:${salt}`,
    KEY_LENGTH,
  );

  return `scrypt:${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  storedPassword: string,
  applicationSalt: string,
): Promise<boolean> {
  if (!/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(storedPassword)) {
    return false;
  }

  const [, salt, hash] = storedPassword.split(':');

  const actualHash = await deriveKey(
    password,
    `${applicationSalt}:${salt}`,
    KEY_LENGTH,
  );

  return timingSafeEqual(Buffer.from(hash, 'hex'), actualHash);
}
