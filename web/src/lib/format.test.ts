import { describe, expect, it } from 'vitest';
import { ago, duration, durationMs, runsOn, targetText } from './format';

describe('duration', () => {
	it('parses Go durations', () => {
		expect(durationMs('1h0m0s')).toBe(3_600_000);
		expect(durationMs('1m30s')).toBe(90_000);
		expect(durationMs('250ms')).toBe(250);
		expect(durationMs('nonsense')).toBeNull();
		expect(durationMs('5x')).toBeNull();
	});
	it('shortens for display', () => {
		expect(duration('168h0m0s')).toBe('7d');
		expect(duration('1h30m0s')).toBe('1h 30m');
		expect(duration('30s')).toBe('30s');
		expect(duration('0s')).toBe('0s');
		expect(duration('odd')).toBe('odd');
		expect(duration(undefined)).toBe('');
	});
});

describe('ago', () => {
	it('is relative to now', () => {
		const now = Date.parse('2026-01-01T12:00:00Z');
		expect(ago('2026-01-01T11:55:00Z', now)).toMatch(/5 minutes ago/);
		expect(ago('', now)).toBe('');
	});
});

describe('runsOn', () => {
	it('names the controller and the agent', () => {
		expect(runsOn(['controller'], 'worker-2')).toBe('the controller');
		expect(runsOn(['agent'])).toBe('the node agent');
		expect(runsOn(['controller', 'agent'], 'worker-2')).toBe('the controller and the agent on worker-2');
		expect(runsOn([])).toBe('');
	});
});

describe('targetText', () => {
	it('names namespaced and cluster targets', () => {
		expect(targetText({ kind: 'Pod', namespace: 'kube-system', name: 'dns-1' })).toBe('Pod kube-system/dns-1');
		expect(targetText({ kind: 'Node', name: 'worker-2' })).toBe('Node worker-2');
	});
});
