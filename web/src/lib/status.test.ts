import { describe, expect, it } from 'vitest';
import { needsAttention, statusStyle } from './status';

describe('statusStyle', () => {
	it("n'affiche jamais un état inconnu avec la couleur d'une panne", () => {
		expect(statusStyle('unknown').color).not.toBe(statusStyle('down').color);
		expect(statusStyle('unknown').label).toBe('Inconnu');
	});

	it('distingue « configuration requise » de « arrêté »', () => {
		expect(statusStyle('config_required').label).toBe('Configuration requise');
	});
});

// Récurrent dans l'évaluation par ablation (eval/agent-ablation) : des agents ne signalaient que
// « arrêté », ou oubliaient « inconnu ». La règle est celle de l'utilisateur (DECISIONS.md, 2026-11-09).
describe('needsAttention', () => {
	it('signale arrêté, dégradé et inconnu, jamais en ligne ni configuration requise', () => {
		expect(needsAttention('down')).toBe(true);
		expect(needsAttention('degraded')).toBe(true);
		expect(needsAttention('unknown')).toBe(true);
		expect(needsAttention('online')).toBe(false);
		expect(needsAttention('config_required')).toBe(false);
	});
});
