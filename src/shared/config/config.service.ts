import { injectable } from 'inversify';
import convict from 'convict';
import convictFormatWithValidator from 'convict-format-with-validator';
import dotenv from 'dotenv';

import type { AppConfig, Config } from './config.interface.js';
import { AUTH_TOKEN_SETTINGS } from '../../modules/user/auth.constant.js';

const REQUIRED_ENVIRONMENT_VARIABLES = [
  'PORT',
  'DB_HOST',
  'DB_URI',
  'SALT',
  'UPLOAD_DIRECTORY',
  'JWT_SECRET',
] as const;

@injectable()
export class ConfigService implements Config {
  private readonly config;

  constructor() {
    dotenv.config();

    ConfigService.checkRequiredEnvironmentVariables();

    convict.addFormats(convictFormatWithValidator);

    this.config = convict<AppConfig>({
      port: {
        doc: 'Порт приложения',
        format: 'port',
        default: 4000,
        env: 'PORT',
      },

      dbHost: {
        doc: 'IP-адрес сервера базы данных',
        format: 'ipaddress',
        default: '127.0.0.1',
        env: 'DB_HOST',
      },

      dbUri: {
        doc: 'Строка подключения к MongoDB',
        format: (value: string) => {
          if (typeof value !== 'string' || !/^mongodb(?:\+srv)?:\/\/\S+$/.test(value)) {
            throw new Error('DB_URI должен быть строкой подключения к MongoDB');
          }
        },
        default: '',
        env: 'DB_URI',
      },

      salt: {
        doc: 'Соль для хеширования',
        format: String,
        default: '',
        env: 'SALT',
      },

      uploadDirectory: {
        doc: 'Директория пользовательских файлов',
        format: String,
        default: 'upload',
        env: 'UPLOAD_DIRECTORY',
      },

      jwtSecret: {
        doc: 'Секрет подписи JWT',
        format: (value: string) => {
          if (
            typeof value !== 'string' ||
            Buffer.byteLength(value, 'utf8') < AUTH_TOKEN_SETTINGS.secretMinBytes
          ) {
            throw new Error(`JWT_SECRET должен содержать минимум ${AUTH_TOKEN_SETTINGS.secretMinBytes} байта`);
          }
        },
        default: '',
        env: 'JWT_SECRET',
      },
    });

    this.config.validate({
      allowed: 'strict',
    });
  }

  public get<K extends keyof AppConfig>(key: K): AppConfig[K] {
    return this.config.get(key) as AppConfig[K];
  }

  private static checkRequiredEnvironmentVariables(): void {
    const missingVariable = REQUIRED_ENVIRONMENT_VARIABLES.find(
      (variable) => !process.env[variable],
    );

    if (missingVariable) {
      throw new Error(`Переменная окружения ${missingVariable} не задана`);
    }
  }
}
