export type Order = 'lines' | 'lines-rtl' | 'columns' | 'columns-rtl' | 'rise' | 'diagonal' | 'shutter';
export type OrderFunction = (column: number, row: number, columns: number, rows: number) => number;

export interface CellOptions {
  /** Which cells come first. Default: 'lines'. */
  order?: Order | OrderFunction;
  /** Characters to draw. Default: GLYPHS.code. */
  glyphs?: string;
  /** Width of the moving edge, as a share of the whole. Default: 0.25. */
  spread?: number;
}
export interface FrameOptions extends CellOptions {
  /** Cell size in CSS pixels. Default: 22. */
  cell?: number;
  color?: string;
  background?: string;
  font?: string;
  /** Beat of the characters. Default: taken from t. */
  frame?: number;
}
export interface PlayOptions extends FrameOptions {
  /** Change the page here: it is fully covered. May return a promise. */
  onCovered?: () => unknown;
  /** Milliseconds, without the time `onCovered` takes. Default: 1400. */
  duration?: number;
  /** A positioned element to cover instead of the window. */
  container?: HTMLElement;
  zIndex?: number;
}

export const ORDERS: Record<Order, OrderFunction>;
export const GLYPHS: Record<'code' | 'digits' | 'latin' | 'arabic', string>;
export function noise(a: number, b?: number, c?: number): number;
export function cellAt(x: number, y: number, cols: number, rows: number, progress: number, tick: number, options?: CellOptions): { level: number; glyph: string } | null;
export function drawFrame(ctx: CanvasRenderingContext2D, width: number, height: number, t: number, options?: FrameOptions): void;
export function play(options?: PlayOptions): Promise<void>;
