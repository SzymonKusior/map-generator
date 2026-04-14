import { Item } from "./Item";
/**
 * Klasa zarządzająca operacjami na plikach
 * @module FileManager
 */
export class FileManager {
  constructor(private tiles: Item[], private saveStateCallback: () => void) {}
  /**
   * Zapisuje aktualny stan mapy do pliku JSON
   *
   */
  async saveToFile() {
    const mapData = {
      tiles: this.tiles.map((tile) => ({
        id: tile.id,
        data: tile.html.toDataURL("image/png", 0.8),
      })),
    };

    const blob = new Blob([JSON.stringify(mapData)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `map-${new Date().toISOString().slice(0, 10)}.json`;
    // document.body.appendChild(a);
    a.click();

    setTimeout(() => {
      // document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }
  /**
   * Wczytuje stan mapy z pliku JSON
   * @param {Event} event - Event wywołany przez input file
   */
  private async loadFromFile(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    try {
      const file = input.files[0];
      const fileContent = await file.text();
      const mapData = JSON.parse(fileContent);

      if (!mapData.tiles || !Array.isArray(mapData.tiles)) {
        throw new Error("Invalid map file format");
      }

      for (const tileData of mapData.tiles) {
        const tile = this.tiles.find((t) => t.id === tileData.id);
        if (!tile) continue;

        const img = new Image();
        img.onload = () => {
          const ctx = tile.html.getContext("2d");
          ctx?.clearRect(0, 0, tile.html.width, tile.html.height);
          ctx?.drawImage(img, 0, 0);
        };
        img.src = tileData.data;
      }

      this.saveStateCallback();
    } catch (error) {
      console.error("Error loading file:", error);
      alert("Error loading map file.");
    } finally {
      input.value = "";
    }
  }

  /**
   * Wywołuje okno dialogowe do wyboru pliku
   */
  triggerFileLoad() {
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".json";
    fileInput.style.display = "none";
    fileInput.addEventListener("change", (e) => this.loadFromFile(e));
    fileInput.click();
  }
}
