<script lang="ts">
	import { ago, datetime } from '../format';
	import { live } from '../live.svelte';

	let { iso, empty = '—' }: { iso?: string | null; empty?: string } = $props();
	// Recomputed on live updates and every 30 s, so "x minutes ago" moves.
	let tick = $state(0);
	$effect(() => {
		const id = setInterval(() => tick++, 30_000);
		return () => clearInterval(id);
	});
	const text = $derived.by(() => {
		void tick;
		void live.cluster;
		return iso ? ago(iso) : '';
	});
</script>

{#if iso}<time datetime={iso} title={datetime(iso)}>{text}</time>{:else}<span class="muted">{empty}</span>{/if}
