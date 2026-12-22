import { describe, expect, it } from 'vitest';
import { autoApproved, pluginActionAllowed } from './status';
import type { PolicyObject } from './types';

const policy = (spec: PolicyObject['spec']): PolicyObject => ({ metadata: { name: 'cluster' }, spec });

describe('autoApproved', () => {
	it('follows the Policy', () => {
		expect(autoApproved(null, 'reboot')).toBe(false);
		expect(autoApproved(policy({}), 'reboot')).toBe(false);
		expect(autoApproved(policy({ autoApprove: ['other'] }), 'reboot')).toBe(false);
		expect(autoApproved(policy({ autoApprove: ['reboot'] }), 'reboot')).toBe(true);
		expect(autoApproved(policy({ autoApprove: ['*'] }), 'reboot')).toBe(true);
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
