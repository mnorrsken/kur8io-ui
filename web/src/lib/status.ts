// Tones for status pills. Every pill shows its text too; the tone only adds
// a colored dot.

import type { PolicyObject } from './types';

export type Tone = 'bad' | 'high' | 'warn' | 'info' | 'ok' | 'none';

const tones: Record<string, Record<string, Tone>> = {
	incident: {
		Detected: 'warn',
		Diagnosed: 'warn',
		Remediating: 'info',
		Verifying: 'info',
		Resolved: 'ok',
		Undiagnosed: 'bad'
	},
	remediation: {
		Pending: 'none',
		AwaitingApproval: 'high',
		Running: 'info',
		Verifying: 'info',
		Succeeded: 'ok',
		Failed: 'bad',
		Rejected: 'none',
		Skipped: 'none'
	},
	step: { Pending: 'none', Running: 'info', Succeeded: 'ok', Failed: 'bad', Skipped: 'none' },
	risk: { low: 'info', high: 'high' },
	mode: { observe: 'none', suggest: 'warn', enforce: 'ok' },
	result: { Pass: 'ok', Fault: 'warn', Error: 'bad' },
	condition: { True: 'ok', False: 'bad', Unknown: 'none' },
	event: { Normal: 'none', Warning: 'warn' }
};

export function tone(kind: keyof typeof tones, value?: string): Tone {
	return (value && tones[kind][value]) || 'none';
}

/** Says in a few words what a mode lets Kuratio do. */
export function modeHelp(mode?: string): string {
	switch (mode) {
		case 'observe':
			return 'records incidents only';
		case 'suggest':
			return 'creates remediations that wait for approval';
		case 'enforce':
			return 'runs low-risk runbooks on its own, and high-risk ones the Policy auto-approves';
	}
	return '';
}

/** Whether the Policy's autoApprove names this high-risk runbook ("*" names all). It counts only in enforce. */
export function autoApproved(policy: PolicyObject | null | undefined, runbook: string): boolean {
	const names = policy?.spec?.autoApprove ?? [];
	return names.includes('*') || names.includes(runbook);
}

/** Whether the Policy lets runbooks run this action of a plugin. */
export function pluginActionAllowed(policy: PolicyObject, plugin: string, action: string): boolean {
	return !!policy.spec?.plugins?.find((p) => p.name === plugin)?.actions?.includes(action);
}

/** Says where a domain's mode comes from. */
export function modeSourceHelp(source?: string): string {
	switch (source) {
		case 'status':
			return 'as the controller applies it';
		case 'spec':
			return 'set in the Policy; the controller has not reported it yet';
		case 'default':
			return 'the Policy default mode';
		case 'none':
			return 'no cluster Policy: every domain observes';
	}
	return '';
}
