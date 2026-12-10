import type { USER_TYPES } from '../shared/constants/validation.constant.js';

export type UserType = (typeof USER_TYPES)[number];

export type User = {
  name: string;
  email: string;
  avatar?: string;
  password: string;
  type: UserType;
};
