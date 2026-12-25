import { describe, expect, it } from 'vitest';
import { approvalText, blockedText, nextHelp, nodeAgentOff, pluginActionAllowed, undiagnosedText } from './status';
import type { PolicyObject } from './types';

const policy = (spec: PolicyObject['spec']): PolicyObject => ({ metadata: { name: 'cluster' }, spec });

describe('nodeAgentOff', () => {
	it('speaks only when Kuratio reports the agent off', () => {
		const p = (status: string): PolicyObject => ({
			metadata: { name: 'cluster' },
			status: { conditions: [{ type: 'NodeAgent', status, message: 'turned off' }] }
		});
		expect(nodeAgentOff(p('False'))).toBe('turned off');
		expect(nodeAgentOff(p('True'))).toBe('');
		expect(nodeAgentOff(policy({}))).toBe('');
		expect(nodeAgentOff(null)).toBe('');
	});
});

describe('nextHelp', () => {
	it('shows a value it does not know', () => {
		expect(nextHelp('Run').short).toBe('runs on its own');
		expect(nextHelp('Later').short).toBe('Later');
	});
});

describe('blockedText', () => {
	it('speaks only when something blocks', () => {
		expect(blockedText('held')).toContain('for now');
		expect(blockedText('stopped')).toContain('stopped');
		expect(blockedText(undefined)).toBe('');
	});
});

describe('pluginActionAllowed', () => {
	it('needs the action listed under the plugin', () => {
		const p = policy({ plugins: [{ name: 'ceph' }, { name: 'cilium', actions: ['RestartAgent'] }] });
		expect(pluginActionAllowed(p, 'cilium', 'RestartAgent')).toBe(true);
		expect(pluginActionAllowed(p, 'ceph', 'RestartDaemon')).toBe(false);
		expect(pluginActionAllowed(p, 'flannel', 'RestartDaemon')).toBe(false);
	});
});

describe('undiagnosedText', () => {
	it('prefers the message of the latest Undiagnosed episode', () => {
		const history = [
			{ time: '2026-01-01T10:00:00Z', phase: 'Undiagnosed', message: 'no runbook matches' },
			{ time: '2026-01-01T11:00:00Z', phase: 'Detected', message: 'the fault came back' },
			{ time: '2026-01-01T11:01:00Z', phase: 'Undiagnosed', message: 'runbook reboot fits, but it needs the node agent' }
		];
		expect(undiagnosedText({ undiagnosedReason: 'NoMatch', history })).toBe(
			'runbook reboot fits, but it needs the node agent'
		);
	});
	it('falls back to the reason in words', () => {
		expect(undiagnosedText({ undiagnosedReason: 'Conflict' })).toBe('more than one runbook matches');
		expect(undiagnosedText({ undiagnosedReason: 'New' })).toBe('');
	});
});

describe('approvalText', () => {
	it('names the user when it is known', () => {
		expect(approvalText('Approved', { user: 'jane', program: 'kur8io-ui' })).toBe('Approved by jane');
		expect(approvalText('Rejected', { program: 'kubectl-edit' })).toBe('Rejected with kubectl-edit');
		expect(approvalText('Approved')).toBe('Approved by a human');
	});
});
