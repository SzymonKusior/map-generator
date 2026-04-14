import { DrawingTool } from "./interfaces";
import { Item } from "./Item";
/**
 * Klasa zarządzająca panelem z dostępnymi elementami
 * @module Items
 *
 */
export class Items {
  private grid: HTMLDivElement | null = null;
  private items: Item[] = [];
  private image: HTMLImageElement;
  mapEditor: DrawingTool;

  constructor(mapEditor: DrawingTool) {
    this.mapEditor = mapEditor;
    this.image = new Image();
    this.image.src = "/dist/assets/spritesheet.png";

    this.createGrid();
    this.image.onload = () => {
      this.addItems();
    };
  }

  /**
   * Dodaje elementy do panelu
   *
   */
  private addItems() {
    const rows = 20;
    const cols = 32;

    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols / 2; j++) {
        this.createItem(i, j);
      }
    }

    for (let i = 0; i < rows; i++) {
      for (let j = cols / 2; j < cols; j++) {
        this.createItem(i, j);
      }
    }

    this.items.forEach((item) => {
      this.grid!.append(item.html);
    });
  }
  /**
   * Tworzy nowy element w panelu
   * @param {number} i - Indeks wiersza w spritesheet
   * @param {number} j - Indeks kolumny w spritesheet
   */
  private createItem(i: number, j: number) {
    const u = this.image.width / 32;

    const item = document.createElement("canvas");
    item.classList.add("item");
    item.width = 25;
    item.height = 25;
    item.classList.add("item");
    const ctx = item.getContext("2d");
    if (ctx) {
      ctx.drawImage(
        this.image,
        j * u + 1,
        i * u + 1,
        u,
        u,
        0,
        0,
        25 + 1,
        25 + 1
      );
      item.addEventListener("click", () => {
        this.mapEditor.draw(item);
      });
      const itemObject = new Item(i * 32 + j, item);
      this.items.push(itemObject);
    }
  }

  /**
   * Tworzy grid dla elementów
   */
  private createGrid() {
    const container = document.querySelector("#items-container")!;
    const h1 = document.createElement("h1");
    h1.innerText = "Items";

    this.grid = document.createElement("div");
    this.grid.classList.add("items-grid");
    this.grid.style.display = "grid";
    this.grid.style.gridTemplateRows = "repeat(40, 25px)";
    this.grid.style.gridTemplateColumns = "repeat(16, 25px)";
    this.grid.style.gap = "2px";
    container.append(h1, this.grid);
  }
}
