import { copyFileSync, cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
rmSync('docs', { recursive: true, force: true });
cpSync('dist', 'docs', { recursive: true });
const shell = readFileSync('docs/index.html', 'utf8');
if (!shell.includes('src="/margindesk/assets/') || !shell.includes('href="/margindesk/assets/')) throw new Error('Pages build must use /margindesk/ asset URLs.');
copyFileSync('docs/index.html', 'docs/404.html');
writeFileSync('docs/.nojekyll', '');
console.log('Prepared static demo in docs/.');
