
import { Phaser } from '../../types';

const FRAGMENT_SHADER = `
precision mediump float;

#define NUM_SAMPLES 10.0

uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform float blurStrength;
uniform vec2 center;

varying vec2 outTexCoord;

void main() {
    vec2 tc = outTexCoord;
    vec2 res = uResolution;
    
    // Convert normalized center to pixel coordinates
    vec2 centerPx = center * res;

    // Direction from center to the current pixel
    vec2 dir = gl_FragCoord.xy - centerPx;
    float dist = length(dir);

    // If blurStrength is zero or we are at/very near the center, no blur is needed.
    // This prevents division by zero when normalizing the direction vector.
    if (blurStrength <= 0.0 || dist < 0.1) {
        gl_FragColor = texture2D(uMainSampler, tc);
        return;
    }

    // The blur is stronger farther from the center
    float distNormalized = dist / length(res);
    float effectiveBlur = blurStrength * (distNormalized * 0.5 + 0.5);

    // Manually normalize direction and scale by blur strength
    // This is safer than \`normalize(dir)\` which is undefined for a zero vector.
    vec2 blurVec = (dir / dist) * effectiveBlur / res;

    // Perform blur sampling
    vec4 color = vec4(0.0);
    for (float i = 0.0; i < NUM_SAMPLES; i++) {
        float offset = (i - (NUM_SAMPLES - 1.0) / 2.0) * 2.0;
        color += texture2D(uMainSampler, tc + blurVec * offset);
    }
    color /= NUM_SAMPLES;

    gl_FragColor = color;
}
`;

export default class RadialBlurPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
    public blurStrength: number = 0;
    // FIX: Replaced Phaser.Math.Vector2 with 'any' as Phaser is not available as a typed namespace.
    private _center: any;

    // FIX: Replaced Phaser.Game with 'any' as Phaser is not available as a typed namespace.
    constructor(game: any) {
        super({
            game: game,
            fragShader: FRAGMENT_SHADER
        });
        
        this._center = new Phaser.Math.Vector2(0.5, 0.5);
    }

    onPreRender() {
        this.set1f('blurStrength', this.blurStrength);
        this.set2f('center', this._center.x, this._center.y);
        this.set2f('uResolution', this.renderer.width, this.renderer.height);
    }
    
    setCenter(x: number, y: number) {
        this._center.set(x, y);
    }
}
