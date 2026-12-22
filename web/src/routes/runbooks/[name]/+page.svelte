<script lang="ts">
	import { page } from '$app/state';
	import ActionView from '#lib/components/ActionView.svelte';
	import CheckTable from '#lib/components/CheckTable.svelte';
	import Conditions from '#lib/components/Conditions.svelte';
	import Events from '#lib/components/Events.svelte';
	import IncidentTable from '#lib/components/IncidentTable.svelte';
	import Loading from '#lib/components/Loading.svelte';
	import Mode from '#lib/components/Mode.svelte';
	import Pill from '#lib/components/Pill.svelte';
	import RemediationTable from '#lib/components/RemediationTable.svelte';
	import Section from '#lib/components/Section.svelte';
	import Time from '#lib/components/Time.svelte';
	import Yaml from '#lib/components/Yaml.svelte';
	import { api, clusterPolicy } from '#lib/api.ts';
	import { Fetcher } from '#lib/fetcher.svelte.ts';
	import { duration, href } from '#lib/format.ts';
	import { live } from '#lib/live.svelte.ts';
	import { autoApproved, tone } from '#lib/status.ts';
	import type { Detail, PolicyObject, RunbookObject } from '#lib/types.ts';

	const name = $derived(page.params.name ?? '');
	const f = new Fetcher<Detail<RunbookObject>>();
	$effect(() => {
		live.cluster;
		const n = name;
		f.run(() => api<Detail<RunbookObject>>('runbooks/' + encodeURIComponent(n)), n);
	});
	// The Policy says whether a high-risk runbook needs approval.
	const pf = new Fetcher<Detail<PolicyObject> | null>();
	$effect(() => {
		live.cluster;
		pf.run(clusterPolicy, 'cluster');
	});
	const policyKnown = $derived(!pf.loading && !pf.error);
	const d = $derived(f.data);
	const o = $derived(d?.object);
	const spec = $derived(o?.spec ?? {});
	const st = $derived(o?.status ?? {});
	const ready = $derived(st.conditions?.find((c) => c.type === 'Ready'));
	// Names in diagnosis.checks that have no Check object.
	const missing = $derived((spec.diagnosis?.checks ?? []).filter((c) => !d?.checks?.some((r) => r.name === c)));
</script>

<svelte:head><title>{name} · Runbooks · Kuratio</title></svelte:head>

<p class="crumb"><a href="/runbooks">Runbooks</a> /</p>
<h1 class="page-title mono">{name}</h1>

<Loading {f}>
	{#if d && o}
		<div class="head">
			<Pill tone={tone('risk', spec.risk)} text="{spec.risk} risk" />
			{#if spec.offline}<span class="pill" title="may run from the agent's cache while the API is down">offline</span>{/if}
			{#if spec.lastResort}<span class="pill" title="runs only after the low-risk runbooks failed, API down"
					>last resort</span
				>{/if}
			{#if ready}<Pill tone={tone('condition', ready.status)} text={ready.status === 'True' ? 'ready' : 'not ready'} />{/if}
			<span class="muted">domain</span>
			{spec.domain}
			<Mode mode={d.mode} source={d.modeSource} />
		</div>
		{#if ready && ready.status !== 'True'}
			<p class="banner bad"><span class="mono">{ready.reason}</span>: {ready.message}</p>
		{/if}
		{#if spec.risk === 'high'}
			{#if !policyKnown}
				<p class="banner info">High risk: waits for a human, unless the Policy auto-approves it.</p>
			{:else if autoApproved(pf.data?.object, name)}
				{#if d.mode === 'enforce'}
					<p class="banner warn">High risk, and auto-approved by the Policy: it runs without waiting for a human.</p>
				{:else}
					<p class="banner info">
						High risk. The Policy auto-approves it, but only in enforce; domain {spec.domain} is in {d.mode}.
					</p>
				{/if}
			{:else}
				<p class="banner info">
					High risk: every remediation from this runbook waits for a human{#if spec.lastResort}, except in enforce as a
						last resort while the API is down{/if}.
				</p>
			{/if}
		{/if}

		<div class="grid2">
			<Section title="Diagnosis">
				<dl class="kv">
					<dt>Name</dt>
					<dd class="mono">{spec.diagnosis?.name}</dd>
					<dt>For checks</dt>
					<dd>
						{#each spec.diagnosis?.checks ?? [] as c, i (c)}{#if i > 0}, {/if}<a class="link mono" href={href('checks', c)}
								>{c}</a
							>{/each}
					</dd>
					<dt>Only when</dt>
					<dd>{#if spec.diagnosis?.when}<span class="code">{spec.diagnosis.when}</span>{:else}always{/if}</dd>
				</dl>
				{#if missing.length}
					<p class="banner warn miss">No Check named {missing.join(', ')}.</p>
				{/if}
			</Section>
			<Section title="Limits">
				<dl class="kv">
					<dt>Verify after</dt>
					<dd>{duration(spec.verification?.delay) || 'default'}</dd>
					<dt>Retries</dt>
					<dd class="num">{spec.verification?.retries ?? 'default'}</dd>
					<dt>Cooldown</dt>
					<dd>{duration(spec.cooldown) || 'default'} <span class="muted">per target</span></dd>
					<dt>Generation</dt>
					<dd class="num">{o.metadata.generation ?? '—'}</dd>
				</dl>
			</Section>
		</div>

		<Section title="Steps" count={spec.steps?.length ?? 0}>
			<ol class="steps">
				{#each spec.steps ?? [] as s, i (s.name)}
					<li class="card pad">
						<div class="step-head">
							<span class="muted num">{i + 1}</span>
							<span class="mono">{s.name}</span>
							{#if s.timeout}<span class="muted">timeout {duration(s.timeout)}</span>{/if}
						</div>
						<ActionView action={s.action} />
						{#if s.preconditions?.length}
							<div class="pre">
								<span class="muted">Runs only if</span>
								{#each s.preconditions as p, j (j)}<div><span class="code">{p}</span></div>{/each}
							</div>
						{/if}
					</li>
				{/each}
			</ol>
		</Section>

		{#if st.breakers?.length}
			<Section title="Circuit breakers" count={st.breakers.length}>
				<table class="table">
					<thead><tr><th>Target</th><th>State</th><th class="r">Failures</th><th>Last failure</th></tr></thead>
					<tbody>
						{#each st.breakers as b (b.target)}
							<tr>
								<td class="mono">{b.target}</td>
								<td>
									<Pill
										tone={b.open ? 'bad' : 'none'}
										text={b.open ? 'open: runbook off for this target' : 'closed'}
									/>
								</td>
								<td class="r num">{b.failures}</td>
								<td><Time iso={b.lastFailureTime} /></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</Section>
		{/if}

		<Section title="Checks" count={d.checks?.length ?? 0} flush><CheckTable rows={d.checks ?? []} /></Section>
		<Section title="Incidents it diagnosed" count={d.incidents?.length ?? 0} flush>
			<IncidentTable rows={d.incidents ?? []} />
		</Section>
		<Section title="Remediations" count={d.remediations?.length ?? 0} flush>
			<RemediationTable rows={d.remediations ?? []} />
		</Section>
		<Section title="Conditions"><Conditions conditions={st.conditions} /></Section>
		<Section title="Events" count={d.events.length}><Events events={d.events} error={d.eventsError} /></Section>
		<Yaml yaml={d.yaml} />
	{/if}
</Loading>

<style>
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin: 8px 0 18px;
		font-size: 13.5px;
	}
	.miss {
		margin-top: 10px;
	}
	.steps {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.step-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
		margin-bottom: 8px;
		font-size: 13px;
	}
	.pre {
		margin-top: 8px;
		font-size: 13px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
</style>
