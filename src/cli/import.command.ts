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
    const [filepath] = parameters;
    if (!filepath || parameters.length !== 1) {
      throw new Error('Использование: --import <filepath>');
    }
    const absolutePath = resolve(process.cwd(), filepath);
    await access(absolutePath);
    let importedCount = 0;
    let lineNumber = 0;

    await this.databaseClient.connect(this.config.get('dbUri'));
    const stream = createReadStream(absolutePath, {encoding: 'utf-8'});
    const reader = createInterface({input: stream, crlfDelay: Infinity});

    try {
      for await (const line of reader) {
        lineNumber++;
        if (!line.trim()) {
          continue;
        }
        const {author, ...offerData} = parseOffer(line);
        const userDto = plainToInstance(CreateUserDto, author);
        const offerDto = plainToInstance(CreateOfferDto, offerData);
        const options = {whitelist: true, forbidUnknownValues: true};
        const userErrors = await validate(userDto, options);
        const offerErrors = await validate(offerDto, options);
        if (userErrors.length > 0 || offerErrors.length > 0) {
          throw new Error(`Некорректные данные TSV в строке ${lineNumber}`);
        }
        let user = await this.userService.findByEmail(userDto.email);
        if (!user) {
          user = await this.userService.create(userDto);
        }
        await this.offerService.create({...offerDto, author: user._id.toString()});
        importedCount++;
      }
      console.log(chalk.green(`Успешно импортировано предложений: ${importedCount}`));
    } finally {
      reader.close();
      stream.destroy();
      await this.databaseClient.disconnect();
    }
  }
}
