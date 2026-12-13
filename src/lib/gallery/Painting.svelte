<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import type { Mesh, MeshBasicMaterial, Texture } from 'three';
	import type { Artwork } from '#lib/content/index.ts';
	import { HANG_HEIGHT_M, spotlightLevel, wallSize, type SizeM } from './layout';
	import { imageTexture, placeholderTexture } from './textures';

	/** One piece on the wall: the image on the front of a shallow stretched-canvas block. */
	interface Props {
		artwork: Artwork;
		x: number;
		/** clicked or tapped: open this piece on its own */
		onselect?: () => void;
		/** pointer moved onto (true) or off (false) the piece */
		onhover?: (hovering: boolean) => void;
		/** the artwork's face, once it exists (undefined again when it goes): used to find it on screen */
		onmesh?: (mesh: Mesh | undefined) => void;
	}
	let { artwork, x, onselect, onhover, onmesh }: Props = $props();

	let face = $state<Mesh>();
	let faceMaterial = $state<MeshBasicMaterial>();

	// the spotlight: full colour when the camera is in front of this piece, darker further off
	const { camera } = useThrelte();
	useTask(() => {
		if (!faceMaterial) return;
		faceMaterial.color.setScalar(spotlightLevel(x - camera.current.position.x));
	});
	$effect(() => {
		onmesh?.(face);
		return () => onmesh?.(undefined);
	});

	const DEPTH_M = 0.035;
	const WALL_OFFSET_M = 0.008; // a hairline gap behind the piece, so it throws a soft shadow on the wall

	// svelte-ignore state_referenced_locally
	const initial = wallSize(artwork.size);
	let size = $state<SizeM>(initial);
	// svelte-ignore state_referenced_locally
	let map = $state.raw<Texture>(placeholderTexture(artwork, initial.width / initial.height));

	$effect(() => {
		// the wall only needs the small copy; the full one is for the single-piece view
		const url = artwork.imageSmall ?? artwork.image;
		if (!url) return;
		let cancelled = false;
		imageTexture(url)
			.then((texture) => {
				if (cancelled) return texture.dispose();
				const { width, height } = texture.image as { width: number; height: number };
				map.dispose();
				map = texture;
				size = wallSize(artwork.size, width / height);
			})
			.catch((error: unknown) => {
				// keep the placeholder; a missing file should not break the whole gallery
				console.warn(`gallery: could not load ${url}`, error);
			});
		return () => {
			cancelled = true;
		};
	});

	$effect(() => () => map.dispose());
</script>

<T.Group position={[x, HANG_HEIGHT_M, WALL_OFFSET_M + DEPTH_M / 2]}>
	<!-- canvas edges -->
	<T.Mesh castShadow receiveShadow>
		<T.BoxGeometry args={[size.width, size.height, DEPTH_M]} />
		<T.MeshStandardMaterial color="#cfc8bc" roughness={0.95} />
	</T.Mesh>
	<!-- the artwork -->
	<T.Mesh
		bind:ref={face}
		position.z={DEPTH_M / 2 + 0.0005}
		onclick={(e: { stopPropagation: () => void }) => {
			e.stopPropagation();
			onselect?.();
		}}
		onpointerenter={() => onhover?.(true)}
		onpointerleave={() => onhover?.(false)}
	>
		<T.PlaneGeometry args={[size.width, size.height]} />
		<!-- unlit and not tone-mapped: in the spotlight the piece shows its true colours, exactly as
		     in the photo (real lighting and tone mapping greyed them out); its brightness alone
		     follows the light, set each frame above. Only the frame edges take the room's light -->
		<T.MeshBasicMaterial bind:ref={faceMaterial} {map} toneMapped={false} />
	</T.Mesh>
</T.Group>
