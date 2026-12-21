<script lang="ts">
	let { yaml }: { yaml: string } = $props();
	let copied = $state(false);

	async function copy() {
		try {
			await navigator.clipboard.writeText(yaml);
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			/* clipboard blocked */
		}
	}
</script>

<details class="card pad">
	<summary class="section-title">YAML</summary>
	<div class="bar"><button class="btn" onclick={copy}>{copied ? 'Copied' : 'Copy'}</button></div>
	<pre class="block">{yaml}</pre>
</details>

<style>
	summary {
		cursor: pointer;
		margin: 0;
	}
	.bar {
		display: flex;
		justify-content: flex-end;
		margin: 8px 0;
	}
</style>
