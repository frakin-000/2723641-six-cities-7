import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import axios from 'axios';
import chalk from 'chalk';

import type { Command } from './command.interface.js';
import type { MockServerData } from '../types/mock-server-data.type.js';

import { OfferGenerator } from './offer.generator.js';
import { convertOfferToTsv } from './offer-to-tsv.js';
import { TsvFileWriter } from './tsv-file-writer.js';

type GenerateOptions = {
  count: number;
  filepath: string;
  url: string;
};

export class GenerateCommand implements Command {
  public readonly name = '--generate';

  public async execute(parameters: string[]): Promise<void> {
    const { count, filepath, url } = GenerateCommand.parseParameters(parameters);
    const response = await axios.get<MockServerData>(url);
    const generator = new OfferGenerator(response.data);
    const absolutePath = resolve(process.cwd(), filepath);

    await mkdir(dirname(absolutePath), { recursive: true });
    await GenerateCommand.writeOffers(generator, count, absolutePath);

    console.log(chalk.green(`Сгенерировано предложений: ${count}`));
    console.log(chalk.green(`Файл сохранён: ${absolutePath}`));
  }

  private static parseParameters(parameters: string[]): GenerateOptions {
    const [countValue, filepath, url] = parameters;

    if (!countValue || !filepath || !url) {
      throw new Error('Использование: --generate <n> <filepath> <url>');
    }

    const count = Number(countValue);

    if (!Number.isInteger(count) || count <= 0) {
      throw new Error('Количество предложений должно быть положительным целым числом.');
    }

    return { count, filepath, url };
  }

  private static async writeOffers(
    generator: OfferGenerator,
    count: number,
    filepath: string,
  ): Promise<void> {
    const writer = new TsvFileWriter(filepath);

    for (let index = 0; index < count; index++) {
      await writer.write(convertOfferToTsv(generator.generate()));
    }

    await writer.end();
  }
}
