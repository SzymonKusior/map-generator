import { Item } from "./Item";
import { DrawingTool } from "./interfaces";
import { Clipboard } from "./Clipboard";
import { ContextMenu } from "./ContextMenu";
import { FileManager } from "./FileManager";

/**
 * Główna klasa edytora mapy implementująca interfejs DrawingTool
 * @module MapEditor
 */

export class MapEditor implements DrawingTool {
  private readonly numRows = 30;
  private readonly numCols = 40;
  private selectedItems: Item[] = [];
  private isControlPressed = false;
  private tiles: Item[] = [];
  private automatCheckbox: HTMLInputElement;
  private isAuto: boolean;
  private history: ImageData[][] = [];
  private historyIndex = -1;
  private isMouseDown = false;
  private initialSelectionState = new Map<Item, boolean>();
  private clipboard: Clipboard;
  private fileManager: FileManager;
  private contextMenu: ContextMenu;

  constructor() {
    this.automatCheckbox = document.createElement("input");
    this.automatCheckbox.type = "checkbox";
    this.isAuto = this.automatCheckbox.checked;

    this.clipboard = new Clipboard(this.numCols);
    this.fileManager = new FileManager(this.tiles, () => this.saveState());

    this.contextMenu = new ContextMenu([
      { text: "Undo", action: () => this.undo(), shortcut: "Ctrl+Z" },
      { text: "Redo", action: () => this.redo(), shortcut: "Ctrl+Y" },
      {
        text: "Cut",
        action: () =>
          this.clipboard.cut(this.selectedItems, () => this.deleteSelected()),
        shortcut: "Ctrl+X",
      },
      {
        text: "Copy",
        action: () => this.clipboard.copy(this.selectedItems),
        shortcut: "Ctrl+C",
      },
      {
        text: "Paste",
        action: () =>
          this.clipboard.paste(this.tiles, this.numRows, this.numCols, () =>
            this.saveState()
          ),
        shortcut: "Ctrl+V",
      },
      { text: "Delete", action: () => this.deleteSelected(), shortcut: "Del" },
      {
        text: "Save to File",
        action: () => this.fileManager.saveToFile(),
        shortcut: "Ctrl+S",
      },
      {
        text: "Load from File",
        action: () => this.fileManager.triggerFileLoad(),
        shortcut: "Ctrl+L",
      },
    ]);

    this.createGrid();
    this.setupEventListeners();
    this.saveState();
  }

  /**
   * Rysuje na wybranych elementach
   * @param {HTMLCanvasElement} brush - wybrany element do rysowania
   */
  draw(brush: HTMLCanvasElement) {
    if (this.selectedItems.length === 0) return;

    this.selectedItems.forEach((item) => {
      const ctx = item.html.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, item.html.width, item.html.height);
      ctx.drawImage(brush, 0, 0);

      if (this.isAuto) {
        item.html.classList.remove("selected");
      }
    });

    if (this.isAuto) {
      const lastSelected = this.selectedItems[this.selectedItems.length - 1];
      const next = this.tiles.find((tile) => tile.id === lastSelected.id + 1);

      if (next) {
        next.html.classList.add("selected");
        this.selectedItems = [next];
      }
    }

    this.saveState();
  }

  /**
   * Tworzy siatkę mapy
   *
   */
  private createGrid() {
    const container = document.querySelector("#map-container")!;
    const h1 = document.createElement("h1");
    h1.innerText = "Map auto:";
    h1.append(this.automatCheckbox);

    const grid = document.createElement("div");
    grid.classList.add("map-grid");
    grid.style.display = "grid";
    grid.style.gridTemplateRows = `repeat(${this.numRows}, 25px)`;
    grid.style.gridTemplateColumns = `repeat(${this.numCols}, 25px)`;

    const fragment = document.createDocumentFragment();
    for (let i = 0; i < this.numRows; i++) {
      for (let j = 0; j < this.numCols; j++) {
        const id = i * this.numCols + j + 1;
        const canvas = document.createElement("canvas");
        canvas.classList.add("item");
        canvas.width = 25;
        canvas.height = 25;

        const item = new Item(id, canvas);
        this.tiles.push(item);
        fragment.appendChild(canvas);
      }
    }

    grid.appendChild(fragment);
    container.append(h1, grid);

    this.tiles.forEach((item) => {
      item.html.addEventListener("click", () => this.handleItemClick(item));
    });
  }

  /**
   * Obsługuje kliknięcie na elemencie
   * @param {Item} item - element, na który kliknięto
   */
  private handleItemClick(item: Item) {
    if (this.isControlPressed) {
      if (this.selectedItems.includes(item)) {
        item.html.classList.remove("selected");
        this.selectedItems = this.selectedItems.filter((t) => t !== item);
      } else {
        item.html.classList.add("selected");
        this.selectedItems.push(item);
      }
    } else {
      this.clearSelection();
      this.selectedItems = [item];
      item.html.classList.add("selected");
    }
  }

  /**
   * usuwa zaznaczenie
   */
  private clearSelection() {
    this.selectedItems.forEach((item) =>
      item.html.classList.remove("selected")
    );
    this.selectedItems = [];
  }

  /**
   * Ustawia listenery na zdarzenia
   */
  private setupEventListeners() {
    document.addEventListener("keydown", (e) => this.handleKeyDown(e));
    document.addEventListener("keyup", (e) => this.handleKeyUp(e));
    document.addEventListener("mousedown", (e) => this.handleMouseDown(e));
    document.addEventListener("contextmenu", (e) => this.handleContextMenu(e));

    this.automatCheckbox.addEventListener("change", () => {
      this.isAuto = this.automatCheckbox.checked;
    });
  }

  /**
   * Obsługuje zdarzenie naciśnięcia klawisza
   * @param {KeyboardEvent} e - zdarzenie klawiatury
   */
  private handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Control" || e.key === "Meta") this.isControlPressed = true;

    if (e.key === "Delete") this.deleteSelected();

    if ((e.ctrlKey || e.metaKey) && e.key === "c")
      this.clipboard.copy(this.selectedItems);
    if ((e.ctrlKey || e.metaKey) && e.key === "x")
      this.clipboard.cut(this.selectedItems, () => this.deleteSelected());
    if ((e.ctrlKey || e.metaKey) && e.key === "v")
      this.clipboard.paste(this.tiles, this.numRows, this.numCols, () =>
        this.saveState()
      );
    if ((e.ctrlKey || e.metaKey) && e.key === "z") {
      this.undo();
      e.preventDefault();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "y") {
      this.redo();
      e.preventDefault();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      this.fileManager.saveToFile();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "l") {
      e.preventDefault();
      this.fileManager.triggerFileLoad();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    if (e.key === "Control" || e.key === "Meta") this.isControlPressed = false;
  }

  private deleteSelected() {
    this.selectedItems.forEach((item) => {
      const ctx = item.html.getContext("2d");
      ctx?.clearRect(0, 0, item.html.width, item.html.height);
    });
    this.saveState();
  }

  private handleMouseDown(e: MouseEvent) {
    if (e.button !== 0) return;
    this.isMouseDown = true;

    this.initialSelectionState.clear();
    this.tiles.forEach((tile) => {
      this.initialSelectionState.set(tile, this.selectedItems.includes(tile));
    });

    const selectDiv = document.createElement("div");
    selectDiv.classList.add("select");
    document.body.append(selectDiv);

    const startX = e.pageX;
    const startY = e.pageY;

    const mouseMove = (e: MouseEvent) => {
      if (!this.isMouseDown) return;

      const left = Math.min(startX, e.pageX);
      const top = Math.min(startY, e.pageY);
      const width = Math.abs(e.pageX - startX);
      const height = Math.abs(e.pageY - startY);

      selectDiv.style.left = `${left}px`;
      selectDiv.style.top = `${top}px`;
      selectDiv.style.width = `${width}px`;
      selectDiv.style.height = `${height}px`;

      this.updateAreaSelection(
        { left, top, right: left + width, bottom: top + height },
        startX,
        startY
      );
    };

    const mouseUp = () => {
      this.isMouseDown = false;
      document.removeEventListener("mousemove", mouseMove);
      document.removeEventListener("mouseup", mouseUp);
      selectDiv.remove();
    };

    document.addEventListener("mousemove", mouseMove);
    document.addEventListener("mouseup", mouseUp);
  }

  private updateAreaSelection(
    bounds: { left: number; top: number; right: number; bottom: number },
    startX: number,
    startY: number
  ) {
    const initialTile = this.getTileAtPoint(startX, startY);
    const initialTileWasSelected =
      initialTile && this.initialSelectionState.get(initialTile);

    const tilesInArea = this.tiles.filter((tile) => {
      const rect = tile.html.getBoundingClientRect();
      const tileLeft = rect.left + window.scrollX;
      const tileRight = rect.right + window.scrollX;
      const tileTop = rect.top + window.scrollY;
      const tileBottom = rect.bottom + window.scrollY;

      return (
        tileRight >= bounds.left &&
        tileLeft <= bounds.right &&
        tileBottom >= bounds.top &&
        tileTop <= bounds.bottom
      );
    });

    if (this.isControlPressed) {
      tilesInArea.forEach((tile) => {
        if (initialTileWasSelected) {
          tile.html.classList.remove("selected");
          this.selectedItems = this.selectedItems.filter((t) => t !== tile);
        } else {
          tile.html.classList.add("selected");
          if (!this.selectedItems.includes(tile)) this.selectedItems.push(tile);
        }
      });

      this.tiles.forEach((tile) => {
        if (!tilesInArea.includes(tile)) {
          const wasSelected = this.initialSelectionState.get(tile);
          if (wasSelected && !this.selectedItems.includes(tile)) {
            tile.html.classList.add("selected");
            this.selectedItems.push(tile);
          }
        }
      });
    } else {
      this.tiles.forEach((tile) => {
        if (!tilesInArea.includes(tile)) {
          tile.html.classList.remove("selected");
          this.selectedItems = this.selectedItems.filter((t) => t !== tile);
        }
      });

      tilesInArea.forEach((tile) => {
        tile.html.classList.add("selected");
        if (!this.selectedItems.includes(tile)) this.selectedItems.push(tile);
      });
    }
  }

  private getTileAtPoint(x: number, y: number): Item | undefined {
    return this.tiles.find((tile) => {
      const rect = tile.html.getBoundingClientRect();
      return (
        x >= rect.left + window.scrollX &&
        x <= rect.right + window.scrollX &&
        y >= rect.top + window.scrollY &&
        y <= rect.bottom + window.scrollY
      );
    });
  }

  private saveState() {
    const state = this.tiles.map((tile) => {
      const ctx = tile.html.getContext("2d", { willReadFrequently: true });
      return (
        ctx?.getImageData(0, 0, tile.html.width, tile.html.height) ||
        new ImageData(1, 1)
      );
    });

    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }

    this.history.push(state);
    this.historyIndex++;

    if (this.history.length > 50) {
      this.history.shift();
      this.historyIndex--;
    }
  }

  undo() {
    if (this.historyIndex > 0) {
      this.historyIndex--;
      this.restoreState(this.history[this.historyIndex]);
    }
  }

  redo() {
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex++;
      this.restoreState(this.history[this.historyIndex]);
    }
  }

  private restoreState(state: ImageData[]) {
    state.forEach((imageData, index) => {
      if (index >= this.tiles.length) return;
      const ctx = this.tiles[index].html.getContext("2d");
      ctx?.putImageData(imageData, 0, 0);
    });
  }

  private handleContextMenu(e: MouseEvent) {
    e.preventDefault();
    this.contextMenu.show(e.clientX, e.clientY);
  }
}
