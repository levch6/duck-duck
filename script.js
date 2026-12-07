const body = document.body;
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* Put a copy of the shared duck into every stage */
const duckTemplate = $("#duck-template");
$$("[data-duck]").forEach((stage) => stage.append(duckTemplate.content.cloneNode(true)));
$("#ducks-on-duty").textContent = $$("svg.duck").length;

/* Radiobutton */
const sizeRadios = $$('input[name="size"]');
const applySize = () => {
  body.dataset.size = sizeRadios.find((radio) => radio.checked).value;
};
sizeRadios.forEach((radio) => radio.addEventListener("change", applySize));
applySize();

/* Checkbox */
const extras = $$('input[name="extra"]');
const applyExtras = () => {
  extras.forEach((box) => body.classList.toggle(`has-${box.value}`, box.checked));
};
extras.forEach((box) => box.addEventListener("change", applyExtras));
applyExtras();

/* Text input */
const nameInput = $("#duck-name");
const nameOutput = $("#name-output");
const nameplate = $("[data-duck-name]");
const applyName = () => {
  const name = nameInput.value.trim();
  nameplate.textContent = name || "Unnamed Duck";
  nameOutput.textContent = name
    ? `Welcome aboard, ${name}.`
    : "A duck with no name is just a bath accessory.";
};
nameInput.addEventListener("input", applyName);
applyName();

/* Tabs */
const tabs = $$('[role="tab"]');
const selectTab = (nextTab, moveFocus = false) => {
  tabs.forEach((tab) => {
    const selected = tab === nextTab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
  });
  if (moveFocus) nextTab.focus();
};
tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (event) => {
    const targets = {
      ArrowRight: tabs[(index + 1) % tabs.length],
      ArrowLeft: tabs[(index - 1 + tabs.length) % tabs.length],
      Home: tabs[0],
      End: tabs[tabs.length - 1],
    };
    const target = targets[event.key];
    if (!target) return;
    event.preventDefault();
    selectTab(target, true);
  });
});

/* Button */
const squeakButton = $("#squeak");
const resetButton = $("#squeak-reset");
const squeakOutput = $("#squeak-output");
const soundToggle = $("#sound-toggle");
const footerSqueaks = $("#footer-squeaks");
let squeaks = 0;
let audioContext;

const squeakMessage = (count) => {
  if (count >= 25) return "HR would like a word.";
  if (count >= 10) return "Your bug is getting nervous.";
  if (count >= 5) return "The neighbours have noticed.";
  return "Squeak!";
};

const playSqueak = () => {
  if (!soundToggle.checked) return;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  audioContext = audioContext || new AudioEngine();
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(900, now);
  oscillator.frequency.exponentialRampToValueAtTime(1700, now + 0.07);
  oscillator.frequency.exponentialRampToValueAtTime(750, now + 0.2);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.23);
};

squeakButton.addEventListener("click", () => {
  squeaks += 1;
  squeakOutput.textContent = `${squeakMessage(squeaks)} Total squeaks: ${squeaks}.`;
  footerSqueaks.textContent = squeaks;
  resetButton.disabled = false;
  playSqueak();
  body.classList.remove("squeaking");
  void body.offsetWidth; // restart the hop animation on rapid clicks
  body.classList.add("squeaking");
});

resetButton.addEventListener("click", () => {
  squeaks = 0;
  footerSqueaks.textContent = squeaks;
  squeakOutput.textContent = "No squeaks yet. Suspiciously quiet.";
  resetButton.disabled = true;
  squeakButton.focus();
});

/* Tooltip */
const tipWrap = $("#tip-wrap");
const tipTrigger = $("#tip-trigger");
const showTip = () => tipWrap.classList.remove("dismissed");
tipWrap.addEventListener("mouseleave", showTip);
tipTrigger.addEventListener("blur", showTip);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") tipWrap.classList.add("dismissed");
});

/* Dropdown list */
const moodSelect = $("#mood");
const moodOutput = $("#mood-output");
const moodLines = {
  supportive: "“You've got this. Probably a missing semicolon.”",
  judging: "“You named that variable what?”",
  sleepy: "“Wake me when the tests pass.”",
  panicked: "“IS THAT PRODUCTION?!”",
};
const applyMood = () => {
  body.dataset.mood = moodSelect.value;
  moodOutput.textContent = moodLines[moodSelect.value];
};
moodSelect.addEventListener("change", applyMood);
applyMood();

/* Data grid */
const grid = $("#duck-grid");
const gridBody = $("tbody", grid);
const headers = $$("th", grid);

headers.forEach((header, column) => {
  const button = $("button", header);
  button.addEventListener("click", () => {
    const direction = header.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
    const sign = direction === "ascending" ? 1 : -1;
    const isNumber = button.dataset.type === "number";
    const cellText = (row) => row.cells[column].textContent.trim();

    const rows = $$("tr", gridBody).sort((a, b) => {
      const result = isNumber
        ? Number(cellText(a)) - Number(cellText(b))
        : cellText(a).localeCompare(cellText(b), "en");
      return result * sign;
    });
    gridBody.append(...rows);

    headers.forEach((other) => {
      other.removeAttribute("aria-sort");
      $(".arrow", other).textContent = "↕";
    });
    header.setAttribute("aria-sort", direction);
    $(".arrow", header).textContent = direction === "ascending" ? "▲" : "▼";
  });
});

/* Textarea and progress bar */
const story = $("#bug-story");
const storyCount = $("#story-count");
const fixProgress = $("#fix-progress");
const progressPercent = $("#progress-percent");
const progressMessage = $("#progress-message");
const STORY_GOAL = 200; // characters of explaining until the bug is "fixed"

const progressNote = (percent) => {
  if (percent >= 100) return "Bug fixed! The duck takes full credit.";
  if (percent >= 60) return "Wait, say that last part again...";
  if (percent > 0) return "Hmm. Go on.";
  return "Start explaining in card 11 and watch this fill up.";
};

const applyStory = () => {
  const length = story.value.length;
  const percent = Math.min(100, Math.round((length / STORY_GOAL) * 100));
  storyCount.textContent = `${length} / ${story.maxLength} characters`;
  fixProgress.value = percent;
  fixProgress.textContent = `${percent}%`;
  progressPercent.textContent = `${percent}%`;
  const note = progressNote(percent);
  if (progressMessage.textContent !== note) progressMessage.textContent = note; // announce only real changes
};
story.addEventListener("input", applyStory);
applyStory();

/* Toggle switch */
const soundOutput = $("#sound-output");
const applySound = () => {
  soundOutput.textContent = soundToggle.checked
    ? "Sound is on. The neighbours have been warned."
    : "Sound is off. The squeaks are silent but still deeply felt.";
};
soundToggle.addEventListener("change", applySound);
applySound();

/* Slider */
const water = $("#water");
const waterOutput = $("#water-output");
const waterNote = $("#water-note");
const applyWater = () => {
  const level = Number(water.value);
  body.style.setProperty("--water-h", `${14 + level * 0.6}px`);
  waterOutput.textContent = `${level}%`;
  if (level === 0) waterNote.textContent = "Bone dry. The duck is not amused.";
  else if (level <= 30) waterNote.textContent = "Comfortable paddling depth.";
  else if (level <= 70) waterNote.textContent = "Rising tide. The duck stays calm.";
  else waterNote.textContent = "Ducks float, so this is fine. Probably.";
};
water.addEventListener("input", applyWater);
applyWater();

/* Modal dialog */
const rentDialog = $("#rent-dialog");
const openDialogButton = $("#open-dialog");
const dialogOutput = $("#dialog-output");
openDialogButton.addEventListener("click", () => {
  rentDialog.returnValue = "";
  rentDialog.showModal();
});
rentDialog.addEventListener("close", () => {
  const duck = nameInput.value.trim() || "Your duck";
  dialogOutput.textContent = rentDialog.returnValue === "confirm"
    ? `${duck} is rented. Please return it by Friday.`
    : "Rental cancelled. The duck pretends not to mind.";
});

/* Surprise me: randomise the duck through the real controls */
const surpriseButton = $("#surprise");
const surpriseOutput = $("#surprise-output");
const duckNames = [
  "Lady Lint", "Captain Null", "Ducktor Debug", "Count Recursion", "Baron von Breakpoint",
  "Admiral Semicolon", "Professor Pond", "Quackers", "Sir Stack-a-Lot", "Duchess of Undefined",
];
const sizeWords = { pocket: "pocket-sized", desk: "desk-sized", bathtub: "bathtub-sized", support: "emotional-support-sized" };
const extraWords = { hat: "a top hat", shades: "sunglasses", bowtie: "a bow tie" };
const moodWords = { supportive: "feeling supportive", judging: "quietly judging you", sleepy: "very sleepy", panicked: "slightly panicking" };
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const listWords = (words) => {
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
};

surpriseButton.addEventListener("click", () => {
  const name = pick(duckNames.filter((candidate) => candidate !== nameInput.value.trim()));
  nameInput.value = name;
  nameInput.dispatchEvent(new Event("input"));

  const size = pick(sizeRadios);
  size.checked = true;
  size.dispatchEvent(new Event("change"));

  extras.forEach((box) => {
    box.checked = Math.random() < 0.5;
    box.dispatchEvent(new Event("change"));
  });

  moodSelect.value = pick([...moodSelect.options]).value;
  moodSelect.dispatchEvent(new Event("change"));

  const worn = extras.filter((box) => box.checked).map((box) => extraWords[box.value]);
  const outfit = worn.length ? `wearing ${listWords(worn)}` : "wearing nothing but confidence";
  surpriseOutput.textContent = `Meet ${name}: ${sizeWords[size.value]}, ${outfit}, ${moodWords[moodSelect.value]}.`;

  body.classList.remove("squeaking");
  void body.offsetWidth; // replay the hop
  body.classList.add("squeaking");
});
