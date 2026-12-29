#!/usr/bin/env node
// tempo [files or folders]   Exits with 1 when it finds something.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { lint } from './lint.js';

const READS = /\.(css|scss|js|jsx|ts|tsx|svelte|vue|astro|html)$/;
const SKIPS = /^(node_modules|dist|build|out|coverage|\..+)$|\.min\.|\.d\.ts$/;

const walk = (path) =>
	statSync(path).isDirectory()
		? readdirSync(path, { withFileTypes: true })
				.filter((entry) => !entry.isSymbolicLink() && !SKIPS.test(entry.name))
				.flatMap((entry) => walk(join(path, entry.name)))
		: READS.test(path)
			? [path]
			: [];

const targets = process.argv.slice(2);
if (targets.length === 0) targets.push('.');
const missing = targets.find((path) => !existsSync(path));
if (missing) {
	console.error(`No such file or folder: ${missing}`);
	process.exit(2);
}

const files = targets.flatMap(walk);
let total = 0;
for (const file of files) {
	const found = lint(readFileSync(file, 'utf8'));
	if (found.length) console.log(`\n${relative('.', file)}`);
	for (const { line, column, rule, message } of found) console.log(`  ${line}:${column}  ${message}  (${rule})`);
	total += found.length;
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
console.log(`${total ? '\n' : ''}${total ? plural(total, 'problem') : 'No problems'} in ${plural(files.length, 'file')}.`);
process.exitCode = total ? 1 : 0;
