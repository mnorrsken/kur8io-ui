<script lang="ts">
	// What Kuratio does with an incident this runbook diagnoses. The answer
	// comes from Kuratio's own rules; the state of the cluster can still hold
	// a remediation, and the banner says so.
	import { nextHelp } from '../status';
	import type { Next } from '../types';

	let { next, lead }: { next: Next; lead: string } = $props();
	const help = $derived(nextHelp(next.next));
	const warn = $derived(help.tone === 'warn' || next.reason === 'AutoApproved');
</script>

<p class="banner {warn ? 'warn' : 'info'}">
	{lead}: {help.text}. <span class="mono">{next.reason}</span>: {next.message}.
	{#if next.next === 'Run' || next.next === 'Approval'}
		<span class="muted">A pause, a maintenance window, a limit or an open breaker can still hold it.</span>
	{/if}
</p>
