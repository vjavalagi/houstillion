// What the browser remembers between visits. Nothing leaves the device.

const KEY = "houstillion.neighborhoods.v1";

const blank = () => ({ found: [], dives: 0, best: 0, timer: true });

export function load() {
  try {
    return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return blank();
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode or full storage: the game still works, it just forgets */
  }
}
