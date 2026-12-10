import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import chalk from 'chalk';
import { inject, injectable } from 'inversify';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import type { Command } from './command.interface.js';
import type { DatabaseClient } from '../shared/database/database-client.interface.js';
import type { Config } from '../shared/config/config.interface.js';
import type { UserService } from '../modules/user/user-service.interface.js';
import type { OfferService } from '../modules/offer/offer-service.interface.js';

import { CreateUserDto } from '../modules/user/dto/create-user.dto.js';
import { CreateOfferDto } from '../modules/offer/dto/create-offer.dto.js';
import { Component } from '../types/component.enum.js';
import { parseOffer } from './offer.parser.js';

type ImportData = {
  userDto: CreateUserDto;
  offerDto: CreateOfferDto;
};

@injectable()
export class ImportCommand implements Command {
  public readonly name = '--import';

  constructor(
    @inject(Component.DatabaseClient)
    private readonly databaseClient: DatabaseClient,
    @inject(Component.UserService)
    private readonly userService: UserService,
    @inject(Component.OfferService)
    private readonly offerService: OfferService,
    @inject(Component.Config)
    private readonly config: Config,
  ) {}

  public async execute(parameters: string[]): Promise<void> {
    const filepath = ImportCommand.getFilepath(parameters);
    await access(filepath);
    await this.databaseClient.connect(this.config.get('dbUri'));

    try {
      const importedCount = await this.processFile(filepath);
      console.log(chalk.green(`Успешно импортировано предложений: ${importedCount}`));
    } finally {
      await this.databaseClient.disconnect();
    }
  }

  private static getFilepath(parameters: string[]): string {
    const [filepath] = parameters;

    if (!filepath || parameters.length !== 1) {
      throw new Error('Использование: --import <filepath>');
    }

    return resolve(process.cwd(), filepath);
  }

  private static async parseLine(line: string, lineNumber: number): Promise<ImportData> {
    const { author, ...offerData } = parseOffer(line);
    const userDto = plainToInstance(CreateUserDto, author);
    const offerDto = plainToInstance(CreateOfferDto, offerData);
    const options = { whitelist: true, forbidUnknownValues: true };
    const userErrors = await validate(userDto, options);
    const offerErrors = await validate(offerDto, options);

    if (userErrors.length > 0 || offerErrors.length > 0) {
      throw new Error(`Некорректные данные TSV в строке ${lineNumber}`);
    }

    return { userDto, offerDto };
  }

  private async processFile(filepath: string): Promise<number> {
    const stream = createReadStream(filepath, { encoding: 'utf-8' });
    const reader = createInterface({ input: stream, crlfDelay: Infinity });
    let importedCount = 0;
    let lineNumber = 0;

    try {
      for await (const line of reader) {
        lineNumber++;
        if (!line.trim()) {
          continue;
        }

        const data = await ImportCommand.parseLine(line, lineNumber);
        await this.saveData(data);
        importedCount++;
      }

      return importedCount;
    } finally {
      reader.close();
      stream.destroy();
    }
  }

  private async saveData({ userDto, offerDto }: ImportData): Promise<void> {
    const existingUser = await this.userService.findByEmail(userDto.email);
    const user = existingUser ?? await this.userService.create(userDto);

    await this.offerService.create({ ...offerDto, author: user._id.toString() });
  }
}
