import { createSubscriber } from 'svelte/reactivity';

// One timer for every time on the page. It runs only while something shows a time.
const subscribe = createSubscriber((update) => {
	const id = setInterval(update, 2000);
	return () => clearInterval(id);
});

/** The current time in milliseconds. What reads it in a template or $derived is redone every 2 seconds. */
export function now(): number {
	subscribe();
	return Date.now();
}
