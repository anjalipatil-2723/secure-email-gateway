const emailInput = document.getElementById("emailInput");
const fileInput = document.getElementById("emailFile");
const fileName = document.getElementById("fileName");
const analyzeButton = document.getElementById("analyzeButton");
const results = document.getElementById("results");
const errorBox = document.getElementById("errorBox");

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  if (!file) return;
  if (file.size > 1024 * 1024) {
    showError("File is too large. Maximum allowed size is 1 MB.");
    fileInput.value = "";
    return;
  }
  emailInput.value = await file.text();
  fileName.textContent = file.name;
  errorBox.classList.add("hidden");
});

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function setStatus(elementId, status) {
  const el = document.getElementById(elementId);
  const clean = String(status || "unknown").toLowerCase();
  el.textContent = clean.toUpperCase();
  el.className = "status-badge " + clean;
}

function readable(value) {
  if (value === null || value === undefined) return "No result available.";
  return JSON.stringify(value, null, 2);
}

analyzeButton.addEventListener("click", async () => {
  errorBox.classList.add("hidden");
  const email = emailInput.value.trim();
  if (!email) return showError("Please paste a complete raw email or select an .eml file.");

  analyzeButton.disabled = true;
  analyzeButton.innerHTML = "Analyzing email…";
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        ip: document.getElementById("ipInput").value.trim(),
        sender: document.getElementById("senderInput").value.trim(),
        helo: document.getElementById("heloInput").value.trim()
      })
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.error + (data.details ? ": " + data.details : "") + (data.hint ? " " + data.hint : ""));
    }

    for (const protocol of ["spf", "dkim", "dmarc"]) {
      const item = data.summary[protocol];
      setStatus(protocol + "Status", item.status);
      document.getElementById(protocol + "Details").textContent = readable(item.details);
    }

    const statuses = ["spf", "dkim", "dmarc"].map(p => data.summary[p].status);
    const overall = statuses.includes("fail") ? "fail" :
      statuses.every(s => s === "pass") ? "pass" : "neutral";
    setStatus("overallBadge", overall);
    document.getElementById("analysisNote").textContent =
      data.note + (data.dmarcSkipReason ? " DMARC skipped: " + data.dmarcSkipReason : "");
    document.getElementById("rawDetails").textContent = readable(data);
    results.classList.remove("hidden");
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showError(error.message || "Unable to analyze this email.");
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.innerHTML = 'Analyze email <span>→</span>';
  }
});
