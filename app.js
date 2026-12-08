const get = id => document.getElementById(id);
const defaultClubs = ["Driver","3-wood","5-wood","4-hybrid","5-iron","6-iron","7-iron","8-iron","9-iron","PW","UW","SW"];
const bagKey = "carry-book-bag-v1";
const savedBag = localStorage.getItem(bagKey);
const clubs = savedBag === null ? [...defaultClubs] : JSON.parse(savedBag);
// Estimated scratch carry in yards. Source: ProYardages handicap chart.
const scratchCarry = {
  "Driver": 250,
  "3-wood": 225,
  "5-wood": 212,
  "4-hybrid": 207,
  "5-iron": 198,
  "6-iron": 183,
  "7-iron": 168,
  "8-iron": 155,
  "9-iron": 143,
  "PW": 130,
  "UW": 120,
  "SW": 95,
  "LW": 90,
};
const club = get("club");
const carry = get("carry");
const displayUnit = get("displayUnit");
const unitKey = "carry-book-unit-v1";
displayUnit.value = localStorage.getItem(unitKey) || "yd";

function formatDistance(yards) {
  const unit = displayUnit.value;
  const distance = unit === "m" ? yards * 0.9144 : yards;
  return `${distance.toFixed(1)} ${unit}`;
}

function updateCarryField() {
  const inMetres = displayUnit.value === "m";
  get("carryLabel").textContent = inMetres ? "Carry (metres)" : "Carry (yards)";
  carry.max = inMetres ? "457.2" : "500";
}

updateCarryField();

displayUnit.onchange = () => {
  localStorage.setItem(unitKey, displayUnit.value);
  carry.value = "";
  updateCarryField();
  refresh();
};
const key = "carry-book-shots-v1";

for (const name of clubs) {
  club.add(new Option(name, name));
}
club.value = clubs.includes("7-iron") ? "7-iron" : clubs[0];

function readShots() {
  const rows = JSON.parse(localStorage.getItem(key) || "[]");

  if (!Array.isArray(rows) || !rows.every(shot =>
    shot &&
    typeof shot.club === "string" &&
    Number.isFinite(shot.yards) &&
    typeof shot.id === "string"
  )) {
    throw new Error("Invalid saved shot data");
  }

  return rows;
}
function render(shots) {
  const averages = get("averages"), history = get("historyList");
  averages.replaceChildren();
  history.replaceChildren();
let previousClub = null;  
for (const name of clubs) {
    const group = shots.filter(s => s.club === name);
    if (!group.length) continue;
    const mean = group.reduce((sum,s) => sum + s.yards,0) / group.length;
    const card = document.createElement("div");
    card.className = "card";
    const result = document.createElement("strong");
    result.textContent = formatDistance(mean);
    card.append(name,result,group.length + (group.length === 1 ? " shot" : " shots"));
if (previousClub !== null) {
  const gap = previousClub.mean - mean;
  const comparison = document.createElement("div");

const gapText = formatDistance(Math.abs(gap));

if (parseFloat(gapText) === 0) {
  comparison.textContent = `Same carry as ${previousClub.name}`;
} else {
  const direction = gap > 0 ? "shorter" : "longer";
  comparison.textContent = `${gapText} ${direction} than ${previousClub.name}`;
}
  card.append(comparison);
}

previousClub = { name: name, mean: mean };    
const reference = scratchCarry[name];
const scratchLine = document.createElement("div");

if (reference === undefined) {
  scratchLine.textContent = "Scratch estimate unavailable";
} else {
const difference = mean - reference;
const differenceText = formatDistance(Math.abs(difference));
let description = "Your carry matches";

if (parseFloat(differenceText) !== 0) {
  const direction = difference > 0 ? "longer" : "shorter";
  description = `You carry ${differenceText} ${direction}`;
}

scratchLine.textContent =
  `Scratch estimate ${formatDistance(reference)} · ${description}`;
}
card.append(scratchLine);
averages.append(card);
  }
  for (const shot of shots.slice().reverse()) {
    const row = document.createElement("div");
    row.className = "row";
    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.setAttribute("aria-label","Remove " + shot.club + " shot of " + shot.yards + " yards");
    remove.onclick = () => update(rows => rows.filter(s => s.id !== shot.id),"Shot removed.");
    row.append(`${shot.club} · ${formatDistance(shot.yards)}`, remove);
    history.append(row);
  }
  if (!shots.length) {
    averages.textContent = "Your first shot starts a club average.";
    history.textContent = "No shots recorded.";
  }
}
function update(change,message) {
  try {
    const shots = change(readShots());
    localStorage.setItem(key,JSON.stringify(shots));
    render(shots);
    get("status").textContent = message;
    return true;
  } catch {
    get("status").textContent = "Could not save changes. Check browser storage access.";
    return false;
  }
}
document.querySelector("form").onsubmit = event => {
  event.preventDefault();
const enteredDistance = carry.valueAsNumber;
const yards = displayUnit.value === "m"
  ? enteredDistance / 0.9144
  : enteredDistance;

const shot = { id: crypto.randomUUID(), club: club.value, yards: yards };
  if (update(rows => [...rows,shot],"Shot saved on this browser.")) {
    carry.value = "";
    carry.focus();
  }
};
function refresh() {
  try {render(readShots());} catch {get("status").textContent = "Could not read saved shots in this browser.";}
}
window.addEventListener("storage",refresh);
refresh();
get("addClub").onclick = () => {
  const selectedClub = club.value;
  const answer = window.prompt(`Which club would you like to add after ${selectedClub}?`);
  if (answer === null) return;

  const name = answer.trim();
  if (name === "") return;

  if (clubs.some(existing => existing.toLowerCase() === name.toLowerCase())) {
    get("status").textContent = "That club is already in your bag.";
    return;
  }

  const position = clubs.indexOf(selectedClub) + 1;
  const updatedBag = [...clubs];
  updatedBag.splice(position, 0, name);

  localStorage.setItem(bagKey, JSON.stringify(updatedBag));
  window.location.reload();
};
get("removeClub").onclick = () => {
  const selectedClub = club.value;

  if (clubs.length === 1) {
    get("status").textContent = "Add another club before removing the last one.";
    return;
  }

  const updatedBag = clubs.filter(name => name !== selectedClub);
  localStorage.setItem(bagKey, JSON.stringify(updatedBag));
  window.location.reload();
};