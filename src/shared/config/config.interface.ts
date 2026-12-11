export type AppConfig = {
  port: number;
  dbHost: string;
  dbUri: string;
  salt: string;
  uploadDirectory: string;
  jwtSecret: string;
};

export interface Config {
  get<K extends keyof AppConfig>(key: K): AppConfig[K];
}
