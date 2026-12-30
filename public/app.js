const list = document.getElementById("jobs");
const savedList = document.getElementById("saved");
const search = document.getElementById("search");
const error = document.getElementById("error");

let jobs = [];
let saved = [];
let updating = false;

async function request(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function showList(target, items) {
  target.innerHTML = "";
  for (const job of items) {
    const li = document.createElement("li");
    li.textContent = `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;

    const button = document.createElement("button");
    button.disabled = updating;
    if (target === savedList) {
      button.textContent = "Remove";
      button.addEventListener("click", () => removeJob(job.id));
    } else if (saved.some((item) => item.id === job.id)) {
      button.textContent = "Saved";
      button.disabled = true;
    } else {
      button.textContent = "Save";
      button.addEventListener("click", () => saveJob(job.id));
    }

    li.append(" ", button);
    target.append(li);
  }
}

function saveJob(jobId) {
  updateSaved("/api/saved", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId }),
  });
}

function removeJob(jobId) {
  updateSaved(`/api/saved/${encodeURIComponent(jobId)}`, { method: "DELETE" });
}

// Each saved jobs request returns the updated list.
async function updateSaved(url, options) {
  updating = true;
  showList(list, jobs);
  showList(savedList, saved);
  error.hidden = true;
  try {
    saved = await request(url, options);
  } catch (err) {
    error.textContent = "Could not update saved jobs. " + err.message;
    error.hidden = false;
  }
  updating = false;
  showList(list, jobs);
  showList(savedList, saved);
}

async function showJobs() {
  const query = search.value;
  error.hidden = true;
  try {
    const results = await request(`/api/jobs?q=${encodeURIComponent(query)}`);
    if (query !== search.value) return;
    jobs = results;
    showList(list, jobs);
  } catch {
    error.textContent = "Could not load jobs. Please try again.";
    error.hidden = false;
  }
}

search.addEventListener("input", showJobs);
showJobs();
updateSaved("/api/saved");
