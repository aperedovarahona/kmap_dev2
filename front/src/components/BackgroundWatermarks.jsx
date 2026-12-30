/**
 * Marcas de agua geométricas decorativas de KMapGraph.
 * Sin símbolos matemáticos ni caracteres raros.
 */
export default function BackgroundWatermarks() {
  return (
    <div className="watermarks" aria-hidden="true">
      <span className="wm-frame wm-frame-1" />
      <span className="wm-frame wm-frame-2" />
      <span className="wm-orbit wm-orbit-1" />
      <span className="wm-orbit wm-orbit-2" />
      <span className="wm wm-bit">KMAP</span>
    </div>
  );
}
