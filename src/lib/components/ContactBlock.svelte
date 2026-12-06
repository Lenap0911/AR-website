<script lang="ts">
	import type { ContactInfo } from '#lib/content/index.ts';

	let { heading, contact, id }: { heading: string; contact: ContactInfo; id?: string } = $props();
</script>

<section class="contact-block" {id}>
	<h2>{heading}</h2>
	<div class="details">
		<span>email: <a href="mailto:{contact.email}">{contact.email}</a></span>
		<span>
			instagram: <a href="https://instagram.com/{contact.instagram}" rel="noopener" target="_blank">
				@{contact.instagram}
			</a>
		</span>
	</div>
</section>
