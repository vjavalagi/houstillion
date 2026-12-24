import { GAME_NAME } from "../shared/game";

const heading = document.createElement("h1");
heading.textContent = GAME_NAME;
document.querySelector("#app")?.append(heading);
