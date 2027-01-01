 
 
export function footprintShader(source){
 const marker='    if (rgba.a < minAlpha) {';
 if(!source.includes('float z2 = dot(vSplatUv, vSplatUv);')||!source.includes(marker))throw new Error('El shader de Spark cambió: revisar la integración de contornos.');
 return source.replace('void main() {','uniform bool esporaFootprints;\n\nvoid main() {').replace(marker,`
    if (esporaFootprints) {
        float radius = sqrt(z2);
        float pixelWidth = max(fwidth(radius), 0.0001);
        float line = 1.0 - smoothstep(0.35 * pixelWidth, 1.25 * pixelWidth, abs(radius - 2.0));
        // Keep opacity tied to this splat's visibility, including birth of gills.
        float lineAlpha = line * min(vRgba.a, 1.0) * 0.8;
        float combinedAlpha = lineAlpha + rgba.a * (1.0 - lineAlpha);
        vec3 lineColor = vec3(0.24, 0.82, 0.95);
        rgba.rgb = (lineColor * lineAlpha + rgba.rgb * rgba.a * (1.0 - lineAlpha)) / max(combinedAlpha, 0.00001);
        rgba.a = combinedAlpha;
    }
${marker}`);
}
export function installFootprints(spark){
 const uniform={value:false};
 spark.material.fragmentShader=footprintShader(spark.material.fragmentShader);
 spark.material.uniforms.esporaFootprints=uniform;
 spark.material.needsUpdate=true;
 return uniform;
}
