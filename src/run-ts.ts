import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

try {
  const [filepath, ...parameters] = process.argv.slice(2);

  if (!filepath || !filepath.endsWith('.ts')) {
    throw new Error('Использование: npm run ts -- src/<module>.ts [arguments]');
  }

  const projectDirectory = fileURLToPath(new URL('../', import.meta.url));
  const sourceDirectory = resolve(projectDirectory, 'src');
  const relativePath = relative(sourceDirectory, resolve(filepath));

  if (
    isAbsolute(relativePath) ||
    relativePath === '..' ||
    relativePath.startsWith(`..${sep}`)
  ) {
    throw new Error('Путь должен указывать на TS-файл в директории src');
  }

  const compiledPath = resolve(
    projectDirectory,
    'dist',
    relativePath.replace(/\.ts$/, '.js'),
  );

  await access(compiledPath);

  const child = spawn(process.execPath, [compiledPath, ...parameters], {
    stdio: 'inherit',
  });
  const [code] = await once(child, 'exit');

  process.exitCode = typeof code === 'number' ? code : 1;
} catch (error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  console.error(`Ошибка запуска TS-файла: ${message}`);
  process.exitCode = 1;
}
