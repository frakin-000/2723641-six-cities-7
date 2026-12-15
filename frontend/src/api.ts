import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { toast } from 'react-toastify';

import { ApiRoute, HttpCode } from './const';
import { Token } from './utils';

export const API_URL = (process.env.REACT_APP_API_URL || 'http://localhost:4000').replace(/\/$/, '');
const REQUEST_TIMEOUT = 5000;

type ApiError = { error?: string };

export const createAPI = (onUnauthorized?: () => void): AxiosInstance => {
  const api = axios.create({
    baseURL: API_URL,
    timeout: REQUEST_TIMEOUT,
  });

  api.interceptors.request.use((config: AxiosRequestConfig) => {
    const token = Token.get();
    config.headers = config.headers || {};

    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  api.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiError>) => {
      const activeToken = Token.get();
      const requestAuthorization = error.config.headers?.Authorization;
      const isOldSession = requestAuthorization && requestAuthorization !== `Bearer ${activeToken}`;

      if (error.response?.status === HttpCode.NoAuth && activeToken && !isOldSession) {
        Token.drop();
        if (error.config.url !== ApiRoute.Status) {
          onUnauthorized?.();
        }
      }

      if (error.config.url !== ApiRoute.Status && !(error.response?.status === HttpCode.NoAuth && isOldSession)) {
        toast.dismiss();
        toast.warn(error.response?.data?.error || error.message);
      }

      return Promise.reject(error);
    }
  );

  return api;
};
