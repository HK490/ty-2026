import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://jkbeccmhztfzopjgmgly.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_N3_TEaxP82kzPco2A35TUg_xMtOoUj5";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const cols = 3;
const rows = 5;
const totalCells = cols * rows; // 3 columns x 5 rows = 15 cells
const CLAIMED_SLOTS_KEY = "claimed_slots_ty_2026";
const grid = document.getElementById("cardGrid");

const uploadIconSVG = `
  <svg class="upload-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/>
  </svg>
`;

const smallUploadSVG = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/>
  </svg>
`;

const removeIconSVG = `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
  </svg>
`;

function getClaimedSlots() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(CLAIMED_SLOTS_KEY) || "[]");
    return new Set(Array.isArray(raw) ? raw.map(Number) : []);
  } catch {
    return new Set();
  }
}

function addClaimedSlot(slotId) {
  const claimed = getClaimedSlots();
  claimed.add(Number(slotId));
  sessionStorage.setItem(CLAIMED_SLOTS_KEY, JSON.stringify([...claimed]));
}

function removeClaimedSlot(slotId) {
  const claimed = getClaimedSlots();
  claimed.delete(Number(slotId));
  sessionStorage.setItem(CLAIMED_SLOTS_KEY, JSON.stringify([...claimed]));
}

function resetCellToEmpty(cell, slotNumber) {
  const img = cell.querySelector(".preview-img");
  const input = cell.querySelector('input[type="file"]');
  const labelSpan = cell.querySelector(".upload-label span");
  const uploadBtn = cell.querySelector(".btn-upload");
  const uploadBtnSpan = cell.querySelector(".btn-upload span");
  const removeBtn = cell.querySelector(".btn-remove");
  const removeBtnSpan = cell.querySelector(".btn-remove span");

  cell.classList.remove("has-image");

  if (img) {
    img.removeAttribute("src");
    img.alt = `Uploaded photo ${slotNumber}`;
    img.style.display = "none";
  }
  if (input) {
    input.value = "";
  }
  if (labelSpan) {
    labelSpan.textContent = "Tap to Upload";
  }
  if (uploadBtn) {
    uploadBtn.disabled = false;
    uploadBtn.title = "Upload image";
  }
  if (uploadBtnSpan) {
    uploadBtnSpan.textContent = "Upload";
  }
  if (removeBtn) {
    removeBtn.disabled = true;
    removeBtn.title = "No image to remove";
  }
  if (removeBtnSpan) {
    removeBtnSpan.textContent = "Remove";
  }
}

function setCellPhoto(cell, imageUrl, slotNumber, isOwnedBySession) {
  const img = cell.querySelector(".preview-img");
  const labelSpan = cell.querySelector(".upload-label span");
  const uploadBtn = cell.querySelector(".btn-upload");
  const uploadBtnSpan = cell.querySelector(".btn-upload span");
  const removeBtn = cell.querySelector(".btn-remove");
  const removeBtnSpan = cell.querySelector(".btn-remove span");

  cell.classList.add("has-image");

  if (img) {
    img.src = imageUrl;
    img.alt = `Uploaded photo ${slotNumber}`;
    img.style.display = "block";
  }
  if (labelSpan) {
    labelSpan.textContent = "Uploaded";
  }

  if (isOwnedBySession) {
    if (uploadBtn) {
      uploadBtn.disabled = false;
      uploadBtn.title = "Replace with a different image";
    }
    if (uploadBtnSpan) {
      uploadBtnSpan.textContent = "Replace";
    }
    if (removeBtn) {
      removeBtn.disabled = false;
      removeBtn.title = "Remove your uploaded image";
    }
    if (removeBtnSpan) {
      removeBtnSpan.textContent = "Remove";
    }
  } else {
    if (uploadBtn) {
      uploadBtn.disabled = true;
      uploadBtn.title = "Slot claimed";
    }
    if (uploadBtnSpan) {
      uploadBtnSpan.textContent = "Claimed";
    }
    if (removeBtn) {
      removeBtn.disabled = true;
      removeBtn.title = "Slot locked once uploaded";
    }
    if (removeBtnSpan) {
      removeBtnSpan.textContent = "Locked";
    }
  }
}

function setCellUploading(cell, isUploading, hasExistingPhoto) {
  const labelSpan = cell.querySelector(".upload-label span");
  const uploadBtn = cell.querySelector(".btn-upload");
  const removeBtn = cell.querySelector(".btn-remove");

  if (uploadBtn) uploadBtn.disabled = isUploading;
  if (removeBtn) removeBtn.disabled = isUploading || !hasExistingPhoto;

  if (labelSpan && !hasExistingPhoto) {
    labelSpan.textContent = isUploading ? "Uploading..." : "Tap to Upload";
  }
}

function buildGridCells() {
  if (!grid) return;
  grid.innerHTML = "";

  for (let i = 1; i <= totalCells; i++) {
    const cell = document.createElement("div");
    cell.className = "grid-cell";
    cell.id = `slot-${i}`;
    const inputId = `file-slot-${i}`;

    cell.innerHTML = `
      <label for="${inputId}" class="upload-label">
        ${uploadIconSVG}
        <span>Tap to Upload</span>
      </label>
      <input type="file" id="${inputId}" accept="image/*" />
      <img class="preview-img" alt="Uploaded photo ${i}" />
      <div class="cell-actions">
        <button type="button" class="action-btn btn-upload" title="Upload image">
          ${smallUploadSVG}
          <span>Upload</span>
        </button>
        <button type="button" class="action-btn btn-remove" title="No image to remove" disabled>
          ${removeIconSVG}
          <span>Remove</span>
        </button>
      </div>
    `;

    const label = cell.querySelector(".upload-label");
    const input = cell.querySelector('input[type="file"]');
    const uploadBtn = cell.querySelector(".btn-upload");
    const removeBtn = cell.querySelector(".btn-remove");

    label.addEventListener("click", (e) => {
      if (cell.classList.contains("has-image")) {
        e.preventDefault();
      }
    });

    uploadBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const canModify =
        !cell.classList.contains("has-image") || getClaimedSlots().has(i);
      if (canModify) {
        input.click();
      }
    });

    removeBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!cell.classList.contains("has-image") || !getClaimedSlots().has(i)) {
        return;
      }
      await handleSlotRemove(i, cell, input);
    });

    input.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const isReplacing = cell.classList.contains("has-image");
      if (isReplacing && !getClaimedSlots().has(i)) return;
      await handleSlotUpload(file, i, cell, input, isReplacing);
    });

    grid.appendChild(cell);
  }
}

async function loadSavedSlots() {
  const { data, error } = await supabase
    .from("card_slots")
    .select("slot_id, image_url");

  if (error) {
    console.error("Error loading slots from Supabase:", error);
    return;
  }

  const claimed = getClaimedSlots();
  data?.forEach((row) => {
    const cell = document.getElementById(`slot-${row.slot_id}`);
    if (cell) {
      setCellPhoto(
        cell,
        row.image_url,
        row.slot_id,
        claimed.has(Number(row.slot_id))
      );
    }
  });
}

async function handleSlotUpload(file, slotId, cell, input, isReplacing) {
  setCellUploading(cell, true, isReplacing);

  const rawExt = file.name.includes(".") ? file.name.split(".").pop() : "jpg";
  const fileExt = rawExt.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const filePath = `slot-${slotId}-${Date.now()}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from("card-images")
    .upload(filePath, file);

  if (uploadError) {
    console.error("Storage upload error:", uploadError);
    alert("Upload failed. Please try again.");
    setCellUploading(cell, false, isReplacing);
    input.value = "";
    return;
  }

  const { data: urlData } = supabase.storage
    .from("card-images")
    .getPublicUrl(filePath);

  const publicUrl = urlData.publicUrl;

  if (isReplacing) {
    const { error: updateError } = await supabase
      .from("card_slots")
      .update({ image_url: publicUrl })
      .eq("slot_id", slotId);

    if (updateError) {
      console.error("Database update error:", updateError);
      alert("Could not replace image. Please try again.");
      setCellUploading(cell, false, true);
      input.value = "";
      return;
    }
  } else {
    const { error: dbError } = await supabase
      .from("card_slots")
      .insert({ slot_id: slotId, image_url: publicUrl });

    if (dbError) {
      console.error("Database insert error:", dbError);
      alert("Someone just claimed this square! Refreshing grid...");
      input.value = "";
      buildGridCells();
      await loadSavedSlots();
      return;
    }
  }

  addClaimedSlot(slotId);
  input.value = "";
  setCellPhoto(cell, publicUrl, slotId, true);
}

async function handleSlotRemove(slotId, cell, input) {
  setCellUploading(cell, true, true);

  const { error: deleteError } = await supabase
    .from("card_slots")
    .delete()
    .eq("slot_id", slotId);

  if (deleteError) {
    console.error("Database delete error:", deleteError);
    alert("Could not remove image. Please try again.");
    setCellUploading(cell, false, true);
    return;
  }

  removeClaimedSlot(slotId);
  resetCellToEmpty(cell, slotId);
  if (input) input.value = "";
}

buildGridCells();
loadSavedSlots();
