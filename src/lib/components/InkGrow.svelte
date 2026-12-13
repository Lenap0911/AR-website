<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * Graphic 1 growing out from one ink patch, smoothly, for the home page intro.
	 *
	 * A WebGL canvas draws graphic 1 only where the growth has arrived. Where it arrives when is a
	 * greyscale map made by scripts/build-ink-intro.mjs (black first, white last). The canvas lays
	 * itself over the ordinary <picture> with the same fit; once it is ready, CSS hides the picture
	 * (see .ink-grow in layout.css). With no WebGL, or reduced motion, it never shows and the
	 * picture stays as it is.
	 */

	const INK_SRC = '/images/graphics/graphic-1-1920.webp';
	const MAP_SRC = '/images/graphics/intro/ink-arrival.png';
	const WIDTH = 1920;
	const HEIGHT = 1080;

	/** start as the figure finishes building: ms into the hero's pull-back (see .hero-art) */
	const START_MS = 2400;
	const DURATION_MS = 1800;
	/** softness of the growing edge, in map units (0..1) */
	const FEATHER = 0.06;

	let canvas: HTMLCanvasElement;
	let ready = $state(false);

	const VERTEX = `
		attribute vec2 corner;
		varying vec2 uv;
		void main() {
			// clip space has y up, the images have their first row at the top
			uv = vec2(corner.x * 0.5 + 0.5, 0.5 - corner.y * 0.5);
			gl_Position = vec4(corner, 0.0, 1.0);
		}`;

	const FRAGMENT = `
		precision mediump float;
		uniform sampler2D ink;
		uniform sampler2D arrival;
		uniform float front;
		uniform float feather;
		varying vec2 uv;
		void main() {
			vec4 colour = texture2D(ink, uv);
			float shown = clamp((front - texture2D(arrival, uv).r) / feather, 0.0, 1.0);
			float alpha = colour.a * shown;
			gl_FragColor = vec4(colour.rgb * alpha, alpha);
		}`;

	function loadImage(src: string): Promise<HTMLImageElement> {
		return new Promise((resolve, reject) => {
			const img = new Image();
			img.onload = () => resolve(img);
			img.onerror = () => reject(new Error(`could not load ${src}`));
			img.src = src;
		});
	}

	function compile(gl: WebGLRenderingContext, type: number, source: string) {
		const shader = gl.createShader(type);
		if (!shader) throw new Error('could not create a shader');
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
			throw new Error(gl.getShaderInfoLog(shader) ?? 'shader did not compile');
		}
		return shader;
	}

	function texture(gl: WebGLRenderingContext, unit: number, image: HTMLImageElement) {
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
	}

	/** Sets up the canvas; returns a function that draws the growth at front 0..1+FEATHER. */
	function setUp(ink: HTMLImageElement, arrival: HTMLImageElement) {
		const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true });
		if (!gl) throw new Error('no WebGL');
		const program = gl.createProgram();
		if (!program) throw new Error('could not create a WebGL program');
		gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
		gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			throw new Error(gl.getProgramInfoLog(program) ?? 'WebGL program did not link');
		}
		gl.useProgram(program);

		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
		const corner = gl.getAttribLocation(program, 'corner');
		gl.enableVertexAttribArray(corner);
		gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

		texture(gl, 0, ink);
		texture(gl, 1, arrival);
		gl.uniform1i(gl.getUniformLocation(program, 'ink'), 0);
		gl.uniform1i(gl.getUniformLocation(program, 'arrival'), 1);
		gl.uniform1f(gl.getUniformLocation(program, 'feather'), FEATHER);
		const front = gl.getUniformLocation(program, 'front');

		return (value: number) => {
			gl.viewport(0, 0, WIDTH, HEIGHT);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.uniform1f(front, value);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		};
	}

	/** How far (ms) the hero's intro already is, so the growth starts in step with it. */
	function heroElapsed(): number {
		const pullBack = document
			.getAnimations()
			.find((a) => a instanceof CSSAnimation && a.animationName === 'intro-pull-back');
		return Number(pullBack?.currentTime ?? 0);
	}

	const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

	onMount(() => {
		// the growth is framed for the sideways story on wider screens, like the hero's intro
		const wanted = matchMedia('(prefers-reduced-motion: no-preference) and (min-width: 641px)');
		if (!wanted.matches) return;

		let frame = 0;
		let cancelled = false;

		Promise.all([loadImage(INK_SRC), loadImage(MAP_SRC)])
			.then(([ink, arrival]) => {
				if (cancelled) return;
				const draw = setUp(ink, arrival);
				const startAt = performance.now() + Math.max(0, START_MS - heroElapsed());
				draw(0);
				ready = true;
				const tick = (now: number) => {
					const t = Math.min(1, Math.max(0, (now - startAt) / DURATION_MS));
					draw(easeInOut(t) * (1 + FEATHER));
					if (t < 1) frame = requestAnimationFrame(tick);
				};
				frame = requestAnimationFrame(tick);
			})
			.catch((error: unknown) => {
				// the ordinary picture stays: nothing is lost but the growth
				console.warn('ink intro: showing graphic 1 without the growth', error);
			});

		return () => {
			cancelled = true;
			cancelAnimationFrame(frame);
		};
	});
</script>

<canvas class="ink-grow" class:ready bind:this={canvas} width={WIDTH} height={HEIGHT} aria-hidden="true"
></canvas>
