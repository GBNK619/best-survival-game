// The wanderer's pack: wood, stone and berries, with counts the HUD reads.
export function createInventory() {
  return { wood: 0, stone: 0, berries: 0, woodGathered: 0, stoneGathered: 0 };
}

export function addItem(inventory, kind, amount) {
  inventory[kind] += amount;
  if (kind === 'wood') inventory.woodGathered += amount;
  if (kind === 'stone') inventory.stoneGathered += amount;
}

export function spendItem(inventory, kind, amount) {
  if (inventory[kind] < amount) return false;
  inventory[kind] -= amount;
  return true;
}

export function hasItem(inventory, kind, amount) {
  return inventory[kind] >= amount;
}
