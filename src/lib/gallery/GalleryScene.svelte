<script lang="ts">
	import { T, useTask } from '@threlte/core';
	import { interactivity } from '@threlte/extras';
	import { PerspectiveCamera, SpotLight } from 'three';
	import type { Artwork } from '#lib/content/index.ts';
	import { HANG_HEIGHT_M, cameraX, hangPositions, wallSize } from './layout';
	import Painting from './Painting.svelte';

	/**
	 * A long, dark gallery wall. The camera walks along it as `progress` goes 0..1, leans a little
	 * towards the pointer, and a small rig of swaying spotlights follows whichever pieces are near,
	 * so the work glows out of the dark. Clicking a piece calls `onselect` with its index.
	 */
	interface Props {
		artworks: readonly Artwork[];
		/** 0..1 through the walk */
		progress: number;
		/** pointer over the gallery, -1..1 on each axis */
		pointer: { x: number; y: number };
		reducedMotion: boolean;
		onselect?: (index: number) => void;
		onhover?: (hovering: boolean) => void;
	}
	let { artworks, progress, pointer, reducedMotion, onselect, onhover }: Props = $props();

	// pointer events on meshes (clicking a painting)
	interactivity();

	// the room matches the site: near-black, warm, with the light only where the work is
	const ROOM = {
		background: '#0e0d0b', // the site's --bg-color
		wall: '#0e0d0b',
		floor: '#0e0d0b',
		skirting: '#16140f'
	} as const;

	const CAMERA_DISTANCE_M = 2.7;
	const EYE_HEIGHT_M = 1.3; // a little below the hanging line, so the floor shows
	const WALL_MARGIN_M = 6; // wall beyond the first and last piece
	const LIGHT_HEIGHT_M = 3.1;
	const LIGHT_OUT_M = 1.5; // how far from the wall the lights hang
	const LIGHT_INTENSITY = 30;
	const RIG_SIZE = 3; // spotlights shared by all pieces: the focused one and its neighbours
	const FOLLOW_RATE = 5; // higher = the camera and lights catch up faster

	const xs = $derived(hangPositions(artworks.map((a) => wallSize(a.size).width)));
	const wallStart = $derived((xs[0] ?? 0) - WALL_MARGIN_M);
	const wallLength = $derived((xs.at(-1) ?? 0) + 2 * WALL_MARGIN_M - (xs[0] ?? 0));

	const camera = new PerspectiveCamera(38, 1, 0.1, 40);
	camera.position.set(0, EYE_HEIGHT_M, CAMERA_DISTANCE_M);

	const rig = Array.from({ length: RIG_SIZE }, () => {
		const light = new SpotLight('#fff3e0', 0, 0, 0.4, 0.65, 2);
		light.position.set(0, LIGHT_HEIGHT_M, LIGHT_OUT_M);
		light.target.position.set(0, HANG_HEIGHT_M, 0);
		light.castShadow = true;
		light.shadow.mapSize.set(1024, 1024);
		light.shadow.bias = -0.0004;
		light.shadow.intensity = 0.55; // soft, see-through gallery shadows
		light.shadow.camera.near = 0.5;
		light.shadow.camera.far = 6;
		return light;
	});

	let time = 0;
	let walkX = 0;

	useTask((delta) => {
		time += delta;
		const follow = 1 - Math.exp(-delta * FOLLOW_RATE);
		walkX += (cameraX(xs, progress) - walkX) * follow;

		const lean = reducedMotion ? { x: 0, y: 0 } : pointer;
		camera.position.set(walkX + lean.x * 0.18, EYE_HEIGHT_M - lean.y * 0.08, CAMERA_DISTANCE_M);
		camera.lookAt(walkX + lean.x * 0.05, HANG_HEIGHT_M - 0.05, 0);

		// the rig centres on the piece in front of the camera; each light takes one piece
		const centre = xs.length ? Math.round(progress * (xs.length - 1)) : 0;
		rig.forEach((light, k) => {
			const index = centre + k - 1;
			const x = xs[index];
			const lit = x !== undefined;
			const sway = reducedMotion ? 0 : Math.sin(time * 0.5 + k * 2.1) * 0.12;
			if (lit) {
				light.position.x += (x + sway - light.position.x) * follow;
				light.target.position.x += (x - light.target.position.x) * follow;
			}
			light.intensity += ((lit ? LIGHT_INTENSITY : 0) - light.intensity) * follow;
			light.target.updateMatrixWorld();
		});
	});

	$effect(() => () => rig.forEach((light) => light.dispose()));
</script>

<T is={camera} makeDefault />

<T.Color attach="background" args={[ROOM.background]} />
<T.AmbientLight intensity={0.35} />
<T.HemisphereLight args={['#4a443b', '#050504', 0.45]} />

{#each rig as light, k (k)}
	<T is={light} />
	<T is={light.target} />
{/each}

<!-- wall and floor ignore the lights (basic, not tone-mapped) so they are exactly the site's
     background colour; only the paintings are lit -->
<T.Mesh position={[wallStart + wallLength / 2, 2, 0]}>
	<T.PlaneGeometry args={[wallLength, 4]} />
	<T.MeshBasicMaterial color={ROOM.wall} toneMapped={false} />
</T.Mesh>

<!-- floor, with a skirting board where it meets the wall -->
<T.Mesh position={[wallStart + wallLength / 2, 0, 3]} rotation.x={-Math.PI / 2}>
	<T.PlaneGeometry args={[wallLength, 6]} />
	<T.MeshBasicMaterial color={ROOM.floor} toneMapped={false} />
</T.Mesh>
<T.Mesh position={[wallStart + wallLength / 2, 0.05, 0.01]}>
	<T.BoxGeometry args={[wallLength, 0.1, 0.02]} />
	<T.MeshBasicMaterial color={ROOM.skirting} toneMapped={false} />
</T.Mesh>

{#each artworks as artwork, i (artwork.slug)}
	<Painting {artwork} x={xs[i]} onselect={() => onselect?.(i)} {onhover} />
{/each}
