export const AUTH_TOKEN_SETTINGS = {
  algorithm: 'HS256',
  type: 'JWT',
  issuer: 'six-cities',
  audience: 'six-cities-api',
  lifetime: '1h',
  secretMinBytes: 32,
  millisecondsPerSecond: 1000,
  requiredClaims: ['sub', 'jti', 'iat', 'exp'],
} as const;
