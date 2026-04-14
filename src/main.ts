import "./style.css";
import { Items } from "./items";
import { MapEditor } from "./MapEditor";

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
    <div id="items-container"></div>
    <div id="map-container"></div>
`;

const mapEditor = new MapEditor();
new Items(mapEditor);
