import { readFile, writeFile } from 'node:fs/promises';

const notices = await Promise.all(['react', 'react-dom', 'scheduler', '@fontsource-variable/inter']
  .map(async name => name + '\n' + await readFile('node_modules/' + name + '/LICENSE', 'utf8')));
await writeFile('dist/NOTICE.txt', notices.join('\n\n'));
