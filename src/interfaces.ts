export interface DrawingTool {
  draw(canvas: HTMLCanvasElement): void;
}
export interface ClipboardItem {
  canvas: HTMLCanvasElement;
  row: number;
  col: number;
}

export interface MenuItem {
  text: string;
  action: () => void;
  shortcut: string;
}

export interface SaveStateCallback {
  (): void;
}
