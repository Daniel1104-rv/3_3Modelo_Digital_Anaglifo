import {
	LinearFilter,
	Matrix3,
	NearestFilter,
	RGBAFormat,
	ShaderMaterial,
	StereoCamera,
	WebGLRenderTarget
} from 'three';
import { FullScreenQuad } from '../postprocessing/Pass.js';

/**
 * AnaglyphEffect RealDepth Edition
 * 🔴 Rojo izquierda | 🔵 Cian derecha
 * Efecto optimizado para profundidad real y sobresalir más en 3D.
 */
class AnaglyphEffect {

	constructor(renderer, width = 512, height = 512) {

		// 🎨 Matrices de color ajustadas para mayor separación y pureza
		this.colorMatrixLeft = new Matrix3().fromArray([
			-0.07, 0.45, -0.08,
			-0.10, 0.80, -0.12,
			-0.02, -0.02, 1.30
		]);

		this.colorMatrixRight = new Matrix3().fromArray([
			0.55, -0.05, -0.02,
			0.55, -0.05, -0.03,
			0.20, -0.02, -0.01
		]);

		const _stereo = new StereoCamera();
		_stereo.eyeSep = 0.7; // 💥 Más separación: más profundidad real

		const _params = { minFilter: LinearFilter, magFilter: NearestFilter, format: RGBAFormat };
		const _renderTargetL = new WebGLRenderTarget(width, height, _params);
		const _renderTargetR = new WebGLRenderTarget(width, height, _params);

		// 🧠 Shader con contraste, nitidez y realce estereoscópico
		const _material = new ShaderMaterial({
			uniforms: {
				mapLeft: { value: _renderTargetL.texture },
				mapRight: { value: _renderTargetR.texture },
				colorMatrixLeft: { value: this.colorMatrixLeft },
				colorMatrixRight: { value: this.colorMatrixRight }
			},

			vertexShader: `
				varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				}
			`,

			fragmentShader: `
				uniform sampler2D mapLeft;
				uniform sampler2D mapRight;
				varying vec2 vUv;
				uniform mat3 colorMatrixLeft;
				uniform mat3 colorMatrixRight;

				void main() {
					vec4 colorL = texture2D(mapLeft, vUv);
					vec4 colorR = texture2D(mapRight, vUv);

					// ✨ Aumentar brillo y contraste entre los ojos
					vec3 color = clamp(
						colorMatrixLeft * pow(colorL.rgb, vec3(1.1)) +
						colorMatrixRight * pow(colorR.rgb, vec3(1.1)),
						0., 1.
					);

					// 🕶️ Más realismo: pequeño boost de gamma
					color = pow(color, vec3(1.15));

					gl_FragColor = vec4(color, max(colorL.a, colorR.a));
					#include <tonemapping_fragment>
					#include <colorspace_fragment>
				}
			`
		});

		const _quad = new FullScreenQuad(_material);

		this.setSize = function (width, height) {
			renderer.setSize(width, height);
			const pixelRatio = renderer.getPixelRatio();
			_renderTargetL.setSize(width * pixelRatio, height * pixelRatio);
			_renderTargetR.setSize(width * pixelRatio, height * pixelRatio);
		};

		this.render = function (scene, camera) {
			const currentRenderTarget = renderer.getRenderTarget();

			if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld();
			if (camera.parent === null && camera.matrixWorldAutoUpdate) camera.updateMatrixWorld();

			// 🧭 Ligeramente más convergencia para empuje de profundidad
			const focusOffset = 0.06; // pequeño offset para mayor “pop-out”
			_stereo.cameraL.position.x -= focusOffset;
			_stereo.cameraR.position.x += focusOffset;

			_stereo.update(camera);

			renderer.setRenderTarget(_renderTargetL);
			renderer.clear();
			renderer.render(scene, _stereo.cameraL);

			renderer.setRenderTarget(_renderTargetR);
			renderer.clear();
			renderer.render(scene, _stereo.cameraR);

			renderer.setRenderTarget(null);
			_quad.render(renderer);

			renderer.setRenderTarget(currentRenderTarget);
		};

		this.dispose = function () {
			_renderTargetL.dispose();
			_renderTargetR.dispose();
			_material.dispose();
			_quad.dispose();
		};
	}
}

export { AnaglyphEffect };
