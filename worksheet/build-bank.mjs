// 문제 은행(bank/*.js)을 화면에서 쓰는 파일 하나(bank.bundle.js)로 묶음. 문제를 고친 뒤 실행함.
//   node build-bank.mjs      (처음 한 번은 esbuild 를 내려받으므로 인터넷이 필요함)
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
execFileSync('npx', ['-y', 'esbuild@0.25.0', 'bank/index.js', '--bundle', '--format=iife', '--global-name=BANK', '--charset=utf8',
  '--minify-whitespace', '--outfile=bank.bundle.js'], { cwd: dirname(fileURLToPath(import.meta.url)), stdio: 'inherit' });
