<script lang="ts">
	import { now } from '../clock.svelte';
	import { age, ago, datetime } from '../format';

	// short: "56s" instead of "56 seconds ago".
	let { iso, empty = '—', short = false }: { iso?: string | null; empty?: string; short?: boolean } = $props();
	const text = $derived(iso ? (short ? age : ago)(iso, now()) : '');
</script>

{#if iso}<time datetime={iso} title={datetime(iso)}>{text}</time>{:else}<span class="muted">{empty}</span>{/if}
