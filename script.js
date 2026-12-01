const cols = 3;
const rows = 5;
const totalCells = cols * rows; // 3 columns x 5 rows = 15 cells
const STORAGE_KEY = "grid_images_3x5";
const grid = document.getElementById("imageGrid");
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://jkbeccmhztfzopjgmgly.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_N3_TEaxP82kzPco2A35TUg_xMtOoUj5";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const TOTAL_SLOTS = 15;
const grid = document.getElementById("cardGrid");

function createGridSlots() {
  if (!grid) return;
  grid.innerHTML = "";

  for (let i = 1; i <= TOTAL_SLOTS; i++) {
    const slot = document.createElement("div");
    slot.className = "slot";
    slot.id = `slot-${i}`;
    slot.innerHTML = `<span>Tap to Upload</span><input type="file" accept="image/*" />`;

    const input = slot.querySelector("input");

    slot.addEventListener("click", () => {
      if (!slot.classList.contains("filled")) {
        input.click();
      }
    });

    input.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      await uploadImage(file, i, slot);
    });

    grid.appendChild(slot);
  }
}

async function loadSavedSlots() {
  const { data, error } = await supabase
    .from("card_slots")
    .select("slot_id, image_url");

  if (error) {
    console.error("Error loading slots:", error);
    return;
  }

  data?.forEach((row) => {
    renderPhotoInSlot(row.slot_id, row.image_url);
  });
}

function renderPhotoInSlot(slotId, imageUrl) {
  const slot = document.getElementById(`slot-${slotId}`);
  if (!slot) return;
  slot.classList.add("filled");
  slot.innerHTML = `<img src="${imageUrl}" alt="Uploaded photo ${slotId}" />`;
}

async function uploadImage(file, slotId, slotElement) {
  const previousContent = slotElement.innerHTML;
  slotElement.innerHTML = `<span>Uploading...</span>`;

  const rawExt = file.name.includes(".") ? file.name.split(".").pop() : "jpg";
  const fileExt = rawExt.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const filePath = `slot-${slotId}-${Date.now()}.${fileExt}`;

  // 1. Upload image to the public 'card-images' bucket
  const { error: uploadError } = await supabase.storage
    .from("card-images")
    .upload(filePath, file);

  if (uploadError) {
    console.error("Storage upload error:", uploadError);
    alert("Upload failed. Please try again.");
    slotElement.innerHTML = previousContent;
    return;
  }

  // 2. Get the public URL for the uploaded image
  const { data: urlData } = supabase.storage
    .from("card-images")
    .getPublicUrl(filePath);

  const publicUrl = urlData.publicUrl;

  // 3. Save the slot assignment in 'card_slots' (fails if slot_id already exists)
  const { error: dbError } = await supabase
    .from("card_slots")
    .insert({ slot_id: slotId, image_url: publicUrl });

  if (dbError) {
    console.error("Database insert error:", dbError);
    alert("Someone just claimed this spot! Refreshing grid...");
    createGridSlots();
    await loadSavedSlots();
    return;
  }

  renderPhotoInSlot(slotId, publicUrl);
}

createGridSlots();
loadSavedSlots();

let savedImages = {};
try {
  savedImages = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
} catch (e) {
  console.error("Could not load saved images:", e);
}

const uploadIconSVG = `
  <svg class="upload-icon" viewBox="0 0 24 24">
    <path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/>
  </svg>
`;

const smallUploadSVG = `
  <svg viewBox="0 0 24 24">
    <path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/>
  </svg>
`;

const removeIconSVG = `
  <svg viewBox="0 0 24 24">
    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
  </svg>
`;

// Compress image before saving so photos don't exceed localStorage limits
function compressImage(file, maxWidth = 600, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedImages));
  } catch (e) {
    alert("Browser storage limit reached! Try removing some images first.");
  }
}

function setCellImage(cell, img, dataUrl) {
  img.src = dataUrl;
  img.style.display = "block";
  cell.classList.add("has-image");
}

function clearCellImage(cell, img, input, cellKey) {
  img.src = "";
  img.style.display = "none";
  input.value = ""; // Allows re-uploading the exact same file again later
  cell.classList.remove("has-image");

  delete savedImages[cellKey];
  saveToStorage();
}

// Build 3 columns x 5 rows grid cells
for (let i = 0; i < totalCells; i++) {
  const cell = document.createElement("div");
  cell.className = "grid-cell";
  const cellKey = `slot-${i}`;
  const inputId = `file-${cellKey}`;

  cell.innerHTML = `
    <label for="${inputId}" class="upload-label">
      ${uploadIconSVG}
      <span>Tap to Upload</span>
    </label>
    <input type="file" id="${inputId}" accept="image/*">
    <img class="preview-img" alt="Uploaded photo ${i + 1}">
    <div class="cell-actions">
      <button type="button" class="action-btn btn-upload" title="Upload or replace image">
        ${smallUploadSVG}
        <span>Upload</span>
      </button>
      <button type="button" class="action-btn btn-remove" title="Remove image">
        ${removeIconSVG}
        <span>Remove</span>
      </button>
    </div>
  `;

  const input = cell.querySelector('input[type="file"]');
  const img = cell.querySelector(".preview-img");
  const uploadBtn = cell.querySelector(".btn-upload");
  const removeBtn = cell.querySelector(".btn-remove");

  // Restore saved image if present
  if (savedImages[cellKey]) {
    setCellImage(cell, img, savedImages[cellKey]);
  }

  // Trigger file picker when clicking the side-by-side Upload button
  uploadBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    input.click();
  });

  // Remove image from this cell and update localStorage
  removeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    clearCellImage(cell, img, input, cellKey);
  });

  // Handle image upload
  input.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const compressedDataUrl = await compressImage(file);
        setCellImage(cell, img, compressedDataUrl);

        savedImages[cellKey] = compressedDataUrl;
        saveToStorage();
      } catch (err) {
        console.error("Error processing image:", err);
      }
    }
  });

  grid.appendChild(cell);
}
