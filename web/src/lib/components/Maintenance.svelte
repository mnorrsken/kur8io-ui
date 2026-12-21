<script lang="ts">
	import Time from './Time.svelte';
	import type { PolicyObject } from '../types';

	let { policy }: { policy: PolicyObject } = $props();
	const nodes = $derived(policy.status?.maintenance ?? []);
	const text: Record<string, string> = {
		Cordoned: 'cordoned',
		Settling: 'back from a reboot, settling'
	};
</script>

{#if nodes.length}
	<table class="table">
		<thead><tr><th>Node</th><th>Why</th><th>Until</th></tr></thead>
		<tbody>
			{#each nodes as n (n.node)}
				<tr>
					<td class="mono">{n.node}</td>
					<td>{text[n.reason] ?? n.reason}</td>
					<td><Time iso={n.untilTime} empty="until uncordoned" /></td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="muted prose-sm note">Kuratio opens no new incident on these nodes.</p>
{:else}
	<p class="muted prose-sm">No node is in maintenance.</p>
{/if}

<style>
	.note {
		margin-top: 8px;
	}
</style>
