export function patchShader(material, key, fn) {
  const prev = material.onBeforeCompile, was = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => { prev.call(material, shader, renderer); fn(shader); };
  material.customProgramCacheKey = () => was + '|' + key;
  return material;
}
