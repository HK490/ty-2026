import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://jkbeccmhztfzopjgmgly.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_N3_TEaxP82kzPco2A35TUg_xMtOoUj5";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const cols = 3;
const rows = 5;
const totalCells = cols * rows; // 3 columns x 5 rows = 15 cells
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
        <button type="button" class="action-btn btn-remove" title="Slot locked once uploaded" disabled>
          ${removeIconSVG}
          <span>Locked</span>
        </button>
      </div>
    `;

    const label = cell.querySelector(".upload-label");
    const input = cell.querySelector('input[type="file"]');
    const uploadBtn = cell.querySelector(".btn-upload");

    label.addEventListener("click", (e) => {
      if (cell.classList.contains("has-image")) {
        e.preventDefault();
      }
    });

    uploadBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!cell.classList.contains("has-image")) {
        input.click();
      }
    });

    input.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file || cell.classList.contains("has-image")) return;
      await handleSlotUpload(file, i, cell, input);
    });

    grid.appendChild(cell);
  }
}

function setCellPhoto(cell, imageUrl, slotNumber) {
  const img = cell.querySelector(".preview-img");
  const labelSpan = cell.querySelector(".upload-label span");
  const uploadBtnSpan = cell.querySelector(".btn-upload span");

  if (img) {
    img.src = imageUrl;
    img.alt = `Uploaded photo ${slotNumber}`;
    img.style.display = "block";
  }
  if (labelSpan) {
    labelSpan.textContent = "Uploaded";
  }
  if (uploadBtnSpan) {
    uploadBtnSpan.textContent = "Claimed";
  }

  cell.classList.add("has-image");
}

function setCellUploading(cell, isUploading) {
  const labelSpan = cell.querySelector(".upload-label span");
  if (labelSpan) {
    labelSpan.textContent = isUploading ? "Uploading..." : "Tap to Upload";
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

  data?.forEach((row) => {
    const cell = document.getElementById(`slot-${row.slot_id}`);
    if (cell) {
      setCellPhoto(cell, row.image_url, row.slot_id);
    }
  });
}

async function handleSlotUpload(file, slotId, cell, input) {
  setCellUploading(cell, true);

  const rawExt = file.name.includes(".") ? file.name.split(".").pop() : "jpg";
  const fileExt = rawExt.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const filePath = `slot-${slotId}-${Date.now()}.${fileExt}`;

  // 1. Upload full-resolution image to the public 'card-images' storage bucket
  const { error: uploadError } = await supabase.storage
    .from("card-images")
    .upload(filePath, file);

  if (uploadError) {
    console.error("Storage upload error:", uploadError);
    alert("Upload failed. Please try again.");
    setCellUploading(cell, false);
    input.value = "";
    return;
  }

  // 2. Retrieve public URL for the stored image
  const { data: urlData } = supabase.storage
    .from("card-images")
    .getPublicUrl(filePath);

  const publicUrl = urlData.publicUrl;

  // 3. Claim the slot row in 'card_slots' (fails if another visitor already inserted this slot_id)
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

  setCellPhoto(cell, publicUrl, slotId);
}

buildGridCells();
loadSavedSlots();
