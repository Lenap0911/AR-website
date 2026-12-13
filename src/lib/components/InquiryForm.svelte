<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		budgets,
		checkImages,
		HONEYPOT,
		MAX_IMAGES,
		mediums,
		type ErrorCode
	} from '#lib/inquiry/schema.ts';

	interface FormState {
		success?: boolean;
		errors?: Record<string, ErrorCode>;
		values?: Record<string, string>;
		serverError?: boolean;
	}

	let {
		kind,
		artwork,
		form,
		action
	}: {
		kind: 'commission' | 'artwork';
		artwork?: { slug: string; title: string };
		/** the page's `form` prop: only set after a no-JavaScript submit to this same page */
		form: FormState | null;
		/** post to another page's action, e.g. "/commission" from the one-page story */
		action?: string;
	} = $props();

	/** result of the last enhanced submit; works even when posting to another page's action */
	let result = $state<FormState | null>(null);
	const current = $derived(result ?? form);

	const messages: Record<ErrorCode, string> = {
		required: 'Please fill this in',
		email: 'Please check your email address',
		date: 'Please pick a date',
		too_long: 'This is a bit too long',
		image: 'Images must be JPG, PNG or WebP, max 1.2 MB each',
		too_many: `Up to ${MAX_IMAGES} images, please`,
		total: 'These images are too big together, please send fewer or smaller ones',
		past: 'Please pick a date in the future'
	};

	// fields that show their own error; anything else gets the general message below
	const shownFields = new Set([
		'name',
		'email',
		'medium',
		'size',
		'budget',
		'deadline',
		'message',
		'references'
	]);

	let submitting = $state(false);
	/** upload problem caught in the browser, before sending (the host rejects big uploads before our code runs) */
	let localUploadError = $state<ErrorCode | null>(null);
	/** names of the reference images picked, shown next to our own "choose files" button */
	let chosenFiles = $state<string[]>([]);

	function onFilesChosen(e: Event & { currentTarget: HTMLInputElement }) {
		localUploadError = null;
		chosenFiles = Array.from(e.currentTarget.files ?? [], (file) => file.name);
	}

	const err = (field: string) =>
		field === 'references' && localUploadError ? localUploadError : current?.errors?.[field];
	const otherError = $derived(Object.keys(current?.errors ?? {}).some((k) => !shownFields.has(k)));
	const val = (field: string) => current?.values?.[field] ?? '';
</script>

{#if current?.success}
	<div class="form-status" role="status">
		<p>Thank you! Your message is on its way, I'll get back to you soon.</p>
	</div>
{:else}
	<form
		class="commission-form"
		method="POST"
		{action}
		enctype="multipart/form-data"
		use:enhance={({ formData, cancel }) => {
			const files = formData
				.getAll('references')
				.filter((f): f is File => f instanceof File && f.size > 0);
			localUploadError = checkImages(files);
			if (localUploadError) {
				cancel();
				return;
			}
			submitting = true;
			return async ({ result: r, update }) => {
				// handled here rather than by update(): SvelteKit only fills the `form` prop
				// for actions on the current page, and this form may post to /commission
				if (r.type === 'success') result = { success: true };
				else if (r.type === 'failure') result = (r.data as FormState) ?? { serverError: true };
				else if (r.type === 'error') result = { serverError: true, values: current?.values };
				else await update();
				submitting = false;
			};
		}}
	>
		<input type="hidden" name="kind" value={kind} />
		{#if artwork}
			<input type="hidden" name="artwork" value={artwork.slug} />
		{/if}

		<!-- honeypot -->
		<div class="hp" aria-hidden="true">
			<label for={HONEYPOT}>Leave this empty</label>
			<input type="text" id={HONEYPOT} name={HONEYPOT} tabindex="-1" autocomplete="off" />
		</div>

		{#if otherError}
			<div class="form-status error" role="alert">
				<p>Something went wrong with this form. Please reload the page and try again.</p>
			</div>
		{/if}

		{#if current?.serverError}
			<div class="form-status error" role="alert">
				<p>Sorry, your message couldn't be sent right now. Please email me directly instead.</p>
			</div>
		{/if}

		{#snippet error(field: string)}
			{#if err(field)}
				<span class="error" id="{field}-error">{messages[err(field)!]}</span>
			{/if}
		{/snippet}

		<div class="field">
			<label for="name">Your name</label>
			<input
				type="text"
				id="name"
				name="name"
				required
				maxlength="200"
				value={val('name')}
				aria-invalid={!!err('name')}
				aria-describedby={err('name') ? 'name-error' : undefined}
			/>
			{@render error('name')}
		</div>

		<div class="field">
			<label for="email">Your email</label>
			<input
				type="email"
				id="email"
				name="email"
				required
				maxlength="320"
				value={val('email')}
				aria-invalid={!!err('email')}
				aria-describedby={err('email') ? 'email-error' : undefined}
			/>
			{@render error('email')}
		</div>

		{#if kind === 'commission'}
			<div class="field">
				<label for="medium">Preferred medium</label>
				<select
					id="medium"
					name="medium"
					value={val('medium') || 'oil'}
					aria-invalid={!!err('medium')}
				>
					{#each mediums as m (m.value)}
						<option value={m.value}>{m.label}</option>
					{/each}
				</select>
				{@render error('medium')}
			</div>

			<div class="field">
				<label for="size">Size / dimensions</label>
				<input
					type="text"
					id="size"
					name="size"
					placeholder="E.g. 40 x 50 cm"
					maxlength="100"
					value={val('size')}
				/>
				{@render error('size')}
			</div>

			<div class="field">
				<label for="budget">Budget range</label>
				<select
					id="budget"
					name="budget"
					value={val('budget') || 'under-150'}
					aria-invalid={!!err('budget')}
				>
					{#each budgets as b (b.value)}
						<option value={b.value}>{b.label}</option>
					{/each}
				</select>
				{@render error('budget')}
			</div>

			<div class="field">
				<label for="deadline">Deadline (if any)</label>
				<input
					type="date"
					id="deadline"
					name="deadline"
					value={val('deadline')}
					aria-invalid={!!err('deadline')}
				/>
				{@render error('deadline')}
			</div>
		{/if}

		<div class="field">
			<label for="message">
				{kind === 'commission' ? "Describe what you'd like" : 'Your message'}
			</label>
			{#if kind === 'commission'}
				<small>Subject, mood, colours, occasion — anything that helps</small>
			{/if}
			<textarea
				id="message"
				name="message"
				required
				maxlength="5000"
				aria-invalid={!!err('message')}
				aria-describedby={err('message') ? 'message-error' : undefined}
				>{val('message') ||
					(artwork ? `Hi Aileen, is "${artwork.title}" still available?` : '')}</textarea
			>
			{@render error('message')}
		</div>

		{#if kind === 'commission'}
			<div class="field">
				<label for="references">Reference images (optional)</label>
				<small>Up to {MAX_IMAGES} photos (JPG, PNG or WebP): mood board, past work you like</small>
				<!-- the browser's own file button speaks the browser's language and font; this one is ours -->
				<div class="file-pick">
					<input
						class="file-input"
						type="file"
						id="references"
						name="references"
						multiple
						accept="image/jpeg,image/png,image/webp"
						aria-invalid={!!err('references')}
						onchange={onFilesChosen}
					/>
					<label for="references" class="file-button">Choose files</label>
					<span class="file-names" aria-live="polite">
						{chosenFiles.length ? chosenFiles.join(', ') : 'No files chosen'}
					</span>
				</div>
				{@render error('references')}
			</div>
		{/if}

		<button type="submit" disabled={submitting}>{submitting ? 'Sending…' : 'Send'}</button>
	</form>
{/if}
