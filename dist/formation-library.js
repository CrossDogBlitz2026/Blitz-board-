import { FORMATIONS } from "./simulation.js?rev=28";
import { DEFENSE_INSTALLS } from "./formation-defense.js?rev=26";
import { defensePackageID } from "./defense-personnel.js?rev=26";
import { runFitSettings } from "./run-fits.js?rev=28";

export { DEFENSE_INSTALLS };

export function defenseInstallKey(play) {
  return defensePackageID(play) + ":" + runFitSettings(play).front;
}

export function installName(side, key) {
  return (side === "defense" ? DEFENSE_INSTALLS[key] : FORMATIONS[key])?.name || "";
}
