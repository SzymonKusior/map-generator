/**
 * Klasa reprezentująca pojedynczy element/kafelek
 * @module Item
 */
export class Item {
  /**
   * Tworzy nowy kafelek
   * @param {number} id - Unikalny identyfikator kafelka
   * @param {HTMLCanvasElement} canvas - Element canvas reprezentujący kafelek
   */
  id: number;
  html: HTMLCanvasElement;

  constructor(id: number, canvas: HTMLCanvasElement) {
    this.id = id;
    this.html = canvas;
  }
}
