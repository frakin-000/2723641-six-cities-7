import { AuthorizationStatus, StoreSlice } from '../../const';
import type { State } from '../../types/state';
import type { User } from '../../types/types';

export const getAuthorizationStatus = ({ [StoreSlice.UserProcess]: userProcess }: State): AuthorizationStatus => userProcess.authorizationStatus;
export const getIsAuthorized = ({ [StoreSlice.UserProcess]: userProcess }: State): boolean => userProcess.authorizationStatus === AuthorizationStatus.Auth;
export const getUser = ({ [StoreSlice.UserProcess]: userProcess }: State): User | null => userProcess.user;
