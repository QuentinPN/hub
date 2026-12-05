import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { statusStyle } from './status';

const SRC = join(import.meta.dirname, '..');

const sources = (dir: string): string[] =>
	readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const path = join(dir, e.name);
		if (e.isDirectory()) return sources(path);
		return /\.(svelte|ts|css|html)$/.test(e.name) && !e.name.endsWith('.test.ts') ? [path] : [];
	});

describe('conventions', () => {
	// Demande explicite de l'utilisateur, malgré l'inspiration Apple : raccourcis à la Windows.
	it('affiche les raccourcis avec Ctrl, jamais avec les symboles Mac', () => {
		const offenders = sources(SRC).filter((f) => /[⌘⌥⇧⌃]/.test(readFileSync(f, 'utf8')));
		expect(offenders).toEqual([]);
	});

	// Svelte échappe tout ce qu'il affiche ; ces API sont les seules portes vers une injection de HTML
	// ou de code (noms de conteneurs, réponses des services tiers…).
	it("n'injecte jamais de HTML ni de code à partir d'une chaîne", () => {
		const sink =
			/\{@html\b|\.(inner|outer)HTML\s*=|insertAdjacentHTML|document\.write|\beval\(|new Function\(/;
		const offenders = sources(SRC).filter((f) => sink.test(readFileSync(f, 'utf8')));
		expect(offenders).toEqual([]);
	});

	// Un agent muet n'est pas une panne du service.
	it("ne montre jamais l'état inconnu avec la couleur d'une panne", () => {
		const down = statusStyle('down').color;
		expect(statusStyle('unknown').color).not.toBe(down);
		expect(statusStyle('config_required').color).not.toBe(down);
	});
});
