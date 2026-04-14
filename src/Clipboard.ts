import { Item } from "./Item";
import { ClipboardItem, SaveStateCallback } from "./interfaces";

/**
 * Klasa zarządzająca schowkiem dla operacji kopiowania/wklejania
 * @module Clipboard
 */
export class Clipboard {
  private items: ClipboardItem[] = [];
  private originalTileData = new Map<Item, ImageData>();
  private numCols: number;

  constructor(numCols: number) {
    this.numCols = numCols;
  }

  /**
   * Kopiuje wybrane elementy do schowka
   * @param {Item[]} selectedItems - Tablica wybranych elementów do skopiowania
   */
  copy(selectedItems: Item[]) {
    console.log(selectedItems);

    if (selectedItems.length === 0) return;

    let minRow = Infinity,
      minCol = Infinity;

    selectedItems.forEach((item) => {
      const row = Math.floor((item.id - 1) / this.numCols);
      const col = (item.id - 1) % this.numCols;
      minRow = Math.min(minRow, row);
      minCol = Math.min(minCol, col);
    });

    this.items = selectedItems.map((item) => {
      const canvas = document.createElement("canvas");
      canvas.width = item.html.width;
      canvas.height = item.html.height;
      const ctx = canvas.getContext("2d");
      console.log("item.html", item.html);

      ctx?.drawImage(item.html, 0, 0);

      const row = Math.floor((item.id - 1) / this.numCols) - minRow;
      const col = ((item.id - 1) % this.numCols) - minCol;
      return { canvas, row, col };
    });
  }

  /**
   * Wywołuje operację wycięcia na wybranych elementach
   * @param {Item[]} selectedItems - Tablica wybranych elementów do wycięcia
   * @param {() => void} deleteCallback - Callback do usunięcia elementów po wycięciu
   */
  cut(selectedItems: Item[], deleteCallback: () => void) {
    this.copy(selectedItems);
    deleteCallback();
  }

  /**
   * Wkleja zawartość schowka na mapę
   * @param {Item[]} tiles - Tablica wszystkich kafelków na mapie
   * @param {number} numRows - Liczba wierszy mapy
   * @param {number} numCols - Liczba kolumn mapy
   * @param {SaveStateCallback} saveStateCallback - Callback do zapisu stanu po wklejeniu
   */
  paste(
    tiles: Item[],
    numRows: number,
    numCols: number,
    saveStateCallback: SaveStateCallback
  ) {
    console.log("paste tiles:", tiles);

    if (this.items.length === 0) return;

    let currentTargetTiles: Item[] = [];
    let currentTargetPosition: { row: number; col: number } | null = null;

    const movePreview = (e: MouseEvent) => {
      const targetTile = this.getTileAtPoint(e.pageX, e.pageY, tiles);
      if (!targetTile) return;

      const targetRow = Math.floor((targetTile.id - 1) / numCols);
      const targetCol = (targetTile.id - 1) % numCols;

      if (
        currentTargetPosition?.row === targetRow &&
        currentTargetPosition?.col === targetCol
      )
        return;
      currentTargetPosition = { row: targetRow, col: targetCol };

      currentTargetTiles.forEach((tile) => {
        const original = this.originalTileData.get(tile);
        if (original) {
          tile.html.getContext("2d")?.putImageData(original, 0, 0);
          tile.html.classList.remove("paste-target");
        }
      });
      this.originalTileData.clear();
      currentTargetTiles = [];

      this.items.forEach((item) => {
        const pasteRow = targetRow + item.row;
        const pasteCol = targetCol + item.col;
        if (
          pasteRow < 0 ||
          pasteRow >= numRows ||
          pasteCol < 0 ||
          pasteCol >= numCols
        )
          return;

        const tileId = pasteRow * numCols + pasteCol + 1;
        const pasteTile = tiles.find((t) => t.id === tileId);
        if (!pasteTile) return;

        const ctx = pasteTile.html.getContext("2d", {
          willReadFrequently: true,
        });
        if (!ctx) return;

        if (!this.originalTileData.has(pasteTile)) {
          this.originalTileData.set(
            pasteTile,
            ctx.getImageData(0, 0, pasteTile.html.width, pasteTile.html.height)
          );
        }

        ctx.globalAlpha = 0.5;
        ctx.drawImage(item.canvas, 0, 0);
        ctx.globalAlpha = 1.0;
        pasteTile.html.classList.add("paste-target");
        currentTargetTiles.push(pasteTile);
      });
    };

    const commitPaste = () => {
      if (!currentTargetPosition) return;

      currentTargetTiles.forEach((tile) => {
        tile.html.classList.remove("paste-target");
        this.originalTileData.delete(tile);
      });

      this.items.forEach((item) => {
        const pasteRow = currentTargetPosition!.row + item.row;
        const pasteCol = currentTargetPosition!.col + item.col;
        if (
          pasteRow < 0 ||
          pasteRow >= numRows ||
          pasteCol < 0 ||
          pasteCol >= numCols
        )
          return;

        const tileId = pasteRow * numCols + pasteCol + 1;
        console.log("tileid", tileId);

        const pasteTile = tiles.find((t) => t.id === tileId);
        console.log("pasteTile", pasteTile);
        pasteTile?.html.getContext("2d")?.clearRect(0, 0, 25, 25);
        pasteTile?.html.getContext("2d")?.drawImage(item.canvas, 0, 0);
      });

      cleanup();
      saveStateCallback();
    };

    const cancelPaste = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        currentTargetTiles.forEach((tile) => {
          const original = this.originalTileData.get(tile);
          if (original) {
            tile.html.getContext("2d")?.putImageData(original, 0, 0);
            tile.html.classList.remove("paste-target");
          }
        });
        cleanup();
      }
    };

    const cleanup = () => {
      this.originalTileData.clear();
      document.removeEventListener("mousemove", movePreview);
      document.removeEventListener("click", commitPaste);
      document.removeEventListener("keydown", cancelPaste);
    };

    document.addEventListener("mousemove", movePreview);
    document.addEventListener("click", commitPaste);
    document.addEventListener("keydown", cancelPaste);
  }

  /**
   * Zwraca kafelek na podstawie pozycji kursora
   * @param {number} x - Pozycja X kursora
   * @param {number} y - Pozycja Y kursora
   * @param {Item[]} tiles - Tablica wszystkich kafelków na mapie
   * @returns {Item | undefined} Kafelek, jeśli znaleziono, w przeciwnym razie undefined
   */
  private getTileAtPoint(
    x: number,
    y: number,
    tiles: Item[]
  ): Item | undefined {
    return tiles.find((tile) => {
      const rect = tile.html.getBoundingClientRect();
      return (
        x >= rect.left + window.scrollX &&
        x <= rect.right + window.scrollX &&
        y >= rect.top + window.scrollY &&
        y <= rect.bottom + window.scrollY
      );
    });
  }

  /**
   * Zwraca elementy schowka
   * @returns {ClipboardItem[]} Tablica elementów schowka
   */
  get clipboardItems(): ClipboardItem[] {
    return this.items;
  }
}
