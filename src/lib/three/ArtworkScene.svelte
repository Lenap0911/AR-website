<script lang="ts">
	import { T, useTask } from '@threlte/core';
	import { Float, OrbitControls, useTexture } from '@threlte/extras';
	import { SRGBColorSpace } from 'three';

	/** A painting hanging in space: textured canvas on a thin frame, gently floating. */
	// the texture is loaded once; ArtworkCanvas remounts this scene ({#key}) when the image changes
	let { image }: { image: string } = $props();

	// svelte-ignore state_referenced_locally
	const texture = useTexture(image, {
		transform: (t) => {
			t.colorSpace = SRGBColorSpace;
			return t;
		}
	});

	let spin = $state(0);
	useTask((delta) => {
		spin += delta * 0.15;
	});
</script>

<T.PerspectiveCamera makeDefault position={[0, 0, 4]} fov={40}>
	<OrbitControls enableDamping enablePan={false} minDistance={2} maxDistance={8} />
</T.PerspectiveCamera>

<T.AmbientLight intensity={0.8} />
<T.DirectionalLight position={[3, 4, 5]} intensity={1.6} />

<Float floatIntensity={0.6} rotationIntensity={0.2}>
	<T.Group rotation.y={Math.sin(spin) * 0.35}>
		{#await texture then map}
			{@const aspect = map.image.width / map.image.height}
			<!-- canvas front -->
			<T.Mesh position.z={0.026}>
				<T.PlaneGeometry args={[1.6 * aspect, 1.6]} />
				<T.MeshStandardMaterial {map} roughness={0.9} transparent />
			</T.Mesh>
			<!-- stretcher bars / canvas depth -->
			<T.Mesh>
				<T.BoxGeometry args={[1.6 * aspect, 1.6, 0.05]} />
				<T.MeshStandardMaterial color="#f2efe9" roughness={1} />
			</T.Mesh>
		{/await}
	</T.Group>
</Float>
