import { FORMATIONS } from "./simulation.js?rev=79";
import { DEFENSE_INSTALLS } from "./formation-defense.js?rev=76";
import { defensePackageID } from "./defense-personnel.js?rev=26";
import { runFitSettings } from "./run-fits.js?rev=79";

export { DEFENSE_INSTALLS };

export function defenseInstallKey(play) {
  return defensePackageID(play) + ":" + runFitSettings(play).front;
}

export function installName(side, key) {
  return (side === "defense" ? DEFENSE_INSTALLS[key] : FORMATIONS[key])?.name || "";
}
