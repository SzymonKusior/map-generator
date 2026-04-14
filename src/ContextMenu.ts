import { MenuItem } from "./interfaces";

/**
 * Klasa implementująca kontekstowe menu, które można wyświetlić w dowolnym miejscu strony
 * @class
 * @example
 * const menu = new ContextMenu([
 *   {
 *     text: "Kopiuj",
 *     shortcut: "Ctrl+C",
 *     action: () => console.log("Kopiuj kliknięte")
 *   },
 *   {
 *     text: "Wklej",
 *     shortcut: "Ctrl+V",
 *     action: () => console.log("Wklej kliknięte")
 *   }
 * ]);
 * menu.show(100, 100);
 */
export class ContextMenu {
  private contextMenu: HTMLDivElement;

  /**
   * Tworzy nową instancję ContextMenu
   * @param {MenuItem[]} menuItems - Tablica obiektów definiujących pozycje menu
   */
  constructor(private menuItems: MenuItem[]) {
    this.contextMenu = document.createElement("div");
    this.contextMenu.className = "context-menu";
    this.contextMenu.style.display = "none";
    this.createMenu();
    document.body.appendChild(this.contextMenu);
  }

  /**
   * Tworzy strukturę DOM menu na podstawie przekazanych pozycji
   *
   */
  private createMenu() {
    this.menuItems.forEach((item) => {
      const menuItem = document.createElement("div");
      menuItem.className = "context-menu-item";
      menuItem.innerHTML = `
        <span>${item.text}</span>
        <span style="color: #aaa; margin-left: 20px;">${item.shortcut}</span>
      `;
      menuItem.addEventListener("click", (e) => {
        e.stopPropagation();
        item.action();
        this.hide();
      });
      this.contextMenu.appendChild(menuItem);
    });
  }

  /**
   * Pokazuje menu w określonej pozycji na ekranie
   * @param {number} x - Pozycja X (w pikselach) od lewej krawędzi okna
   * @param {number} y - Pozycja Y (w pikselach) od górnej krawędzi okna
   */
  show(x: number, y: number) {
    this.contextMenu.style.left = `${x}px`;
    this.contextMenu.style.top = `${y}px`;
    this.contextMenu.style.display = "block";
    const clickHandler = () => {
      this.hide();
      document.removeEventListener("click", clickHandler);
    };
    document.addEventListener("click", clickHandler);
  }

  /**
   * Ukrywa menu
   */
  hide() {
    this.contextMenu.style.display = "none";
  }
}
