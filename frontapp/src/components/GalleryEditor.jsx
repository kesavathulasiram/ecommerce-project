import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, IconButton, LinearProgress, TextField, Tooltip, Typography } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import PhotoCameraRoundedIcon from "@mui/icons-material/PhotoCameraRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import {
  ACCEPTED_IMAGE_TYPES,
  DEFAULT_MAX_IMAGE_BYTES,
  MAX_IMAGES,
  addImage,
  formatBytes,
  itemFromLink,
  moveImage,
  optimizeUrl,
  removeImage,
  validateImageFile,
} from "../utils/gallery";
import { deleteUploadedImage, getImageConfig, uploadImage } from "../services/imageApi";
import { getErrorMessage } from "../services/api";

let stagedCounter = 0;

/**
 * Admin: manage a product's images.
 * value / onChange work with items { url, publicId, fresh } (see utils/gallery.js). The first item is the main image.
 * Files are chosen, previewed on this device, and only sent when "Upload" is pressed. The server validates and stores them in Cloudinary.
 */
const GalleryEditor = ({ value, onChange }) => {
  const [config, setConfig] = useState({ loading: true, enabled: false, maxFileBytes: DEFAULT_MAX_IMAGE_BYTES });
  const [staged, setStaged] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { severity, text }
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");
  const [dragging, setDragging] = useState(false);

  const fileInput = useRef(null);
  const cameraInput = useRef(null);
  const replaceInput = useRef(null);
  const replaceTarget = useRef(null); // url of the image the next chosen file will replace
  const valueRef = useRef(value);
  const stagedRef = useRef(staged);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    stagedRef.current = staged;
  }, [staged]);

  useEffect(() => {
    let alive = true;
    getImageConfig()
      .then((c) => alive && setConfig({ loading: false, enabled: Boolean(c.enabled), maxFileBytes: c.maxFileBytes || DEFAULT_MAX_IMAGE_BYTES }))
      .catch(() => alive && setConfig({ loading: false, enabled: false, maxFileBytes: DEFAULT_MAX_IMAGE_BYTES, failed: true }));
    return () => {
      alive = false;
    };
  }, []);

  // free the browser memory used by previews when the editor goes away
  useEffect(
    () => () => {
      stagedRef.current.forEach((s) => URL.revokeObjectURL(s.preview));
    },
    []
  );

  const emit = (items) => {
    valueRef.current = items;
    onChange(items);
  };

  /* ------------------------------------------------------------ choosing files (preview happens here) */

  const stageFiles = (fileList, replaceUrl = null) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setNotice(null);

    let room = MAX_IMAGES - valueRef.current.length - stagedRef.current.filter((s) => !s.replaceUrl).length;
    const next = [];
    let skipped = 0;

    for (const file of files) {
      if (replaceUrl) {
        // a replacement only ever takes one file and one slot
        if (next.length > 0) {
          skipped += 1;
          continue;
        }
      } else if (room <= 0) {
        skipped += 1;
        continue;
      } else {
        room -= 1;
      }
      next.push({
        id: ++stagedCounter,
        file,
        preview: URL.createObjectURL(file),
        invalid: validateImageFile(file, config.maxFileBytes), // a problem with the file itself: it can never be uploaded
        uploadError: "", // a problem while uploading: can be retried
        status: "ready",
        progress: 0,
        replaceUrl,
      });
    }

    if (replaceUrl) {
      // choosing again replaces the earlier pending replacement for the same image
      stagedRef.current.filter((s) => s.replaceUrl === replaceUrl).forEach((s) => URL.revokeObjectURL(s.preview));
      setStaged((cur) => [...cur.filter((s) => s.replaceUrl !== replaceUrl), ...next]);
    } else {
      setStaged((cur) => [...cur, ...next]);
    }
    if (skipped > 0) {
      setNotice({ severity: "warning", text: `A product can have at most ${MAX_IMAGES} images. ${skipped} file(s) were not added.` });
    }
  };

  const unstage = (id) => {
    const target = stagedRef.current.find((s) => s.id === id);
    if (target) URL.revokeObjectURL(target.preview);
    setStaged((cur) => cur.filter((s) => s.id !== id));
  };

  const onPick = (e) => {
    stageFiles(e.target.files);
    e.target.value = ""; // lets the same file be chosen again
  };

  const onPickReplacement = (e) => {
    stageFiles(e.target.files, replaceTarget.current);
    e.target.value = "";
    replaceTarget.current = null;
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (config.enabled && !busy) stageFiles(e.dataTransfer.files);
  };

  /* ------------------------------------------------------------ uploading */

  const patchStaged = (id, patch) => setStaged((cur) => cur.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const discardStored = async (item) => {
    // an image uploaded in this session and never saved can be removed from storage right away
    if (item?.fresh && item.publicId) {
      try {
        await deleteUploadedImage(item.publicId);
        return true;
      } catch {
        return false;
      }
    }
    return true; // saved images are deleted from storage by the server when the product is saved
  };

  const uploadAll = async () => {
    const queue = stagedRef.current.filter((s) => !s.invalid && s.status !== "uploading");
    if (queue.length === 0) return;
    setBusy(true);
    setNotice(null);
    let uploaded = 0;
    let failed = 0;

    for (const s of queue) {
      patchStaged(s.id, { status: "uploading", progress: 0, uploadError: "" });
      try {
        const result = await uploadImage(s.file, (p) => patchStaged(s.id, { progress: p }));
        const item = { url: result.url, publicId: result.publicId, fresh: true };
        const current = valueRef.current;

        if (s.replaceUrl) {
          const at = current.findIndex((i) => i.url === s.replaceUrl);
          if (at >= 0) {
            const old = current[at];
            const copy = [...current];
            copy[at] = item; // same position, so a replaced main image stays the main image
            emit(copy);
            await discardStored(old);
          } else if (current.length < MAX_IMAGES) {
            emit([...current, item]);
          } else {
            await discardStored(item);
          }
        } else if (current.length < MAX_IMAGES) {
          emit([...current, item]);
        } else {
          await discardStored(item);
        }
        uploaded += 1;
        unstage(s.id);
      } catch (error) {
        failed += 1;
        patchStaged(s.id, { status: "failed", progress: 0, uploadError: getErrorMessage(error, "Upload failed") });
      }
    }

    setBusy(false);
    if (failed === 0) {
      setNotice({ severity: "success", text: `${uploaded} image(s) uploaded. Press Save on the product to keep them.` });
    } else {
      setNotice({ severity: "error", text: `${failed} upload(s) failed (${uploaded} succeeded). Fix the problem and press Upload again.` });
    }
  };

  /* ------------------------------------------------------------ existing images */

  const removeItem = async (index) => {
    const item = valueRef.current[index];
    setBusy(true);
    const ok = await discardStored(item);
    emit(removeImage(valueRef.current, valueRef.current.findIndex((i) => i.url === item.url)));
    setBusy(false);
    if (!ok) {
      setNotice({ severity: "warning", text: "The image was removed from this product, but it could not be deleted from storage right now. You can delete it in your Cloudinary Media Library." });
    } else if (item.publicId && !item.fresh) {
      setNotice({ severity: "info", text: "The image will be deleted from storage when you save the product." });
    }
  };

  const chooseReplacement = (item) => {
    replaceTarget.current = item.url;
    replaceInput.current?.click();
  };

  const addLink = () => {
    const result = addImage(value.map((i) => i.url), linkUrl);
    setLinkError(result.error);
    if (!result.error) {
      emit([...value, itemFromLink(linkUrl.trim())]);
      setLinkUrl("");
    }
  };

  const pendingCount = staged.filter((s) => !s.invalid).length;
  const accept = ACCEPTED_IMAGE_TYPES.join(",");
  const capacityLeft = MAX_IMAGES - value.length - staged.filter((s) => !s.replaceUrl).length;

  return (
    <Box className="ec-ge" aria-label="Product images">
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Product images ({value.length}/{MAX_IMAGES}). The first image is the main image.
      </Typography>

      {/* ---------- current images ---------- */}
      {value.length > 0 && (
        <div className="ec-ge-grid">
          {value.map((item, i) => (
            <div className={`ec-ge-card ${i === 0 ? "main" : ""}`} key={item.url}>
              <div className="ec-ge-thumb">
                <img src={optimizeUrl(item.url, 240)} alt={`Product image ${i + 1}`} loading="lazy" />
                {i === 0 && <span className="ec-ge-badge main">Main</span>}
                {item.fresh && <span className="ec-ge-badge fresh">Not saved yet</span>}
              </div>
              <div className="ec-ge-actions">
                {i !== 0 && (
                  <Tooltip title="Make this the main image">
                    <span>
                      <IconButton size="small" aria-label="Make main image" disabled={busy} onClick={() => emit(moveImage(value, i, 0))}>
                        <StarRoundedIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                )}
                <IconButton size="small" aria-label="Move earlier" disabled={busy || i === 0} onClick={() => emit(moveImage(value, i, i - 1))}>
                  <ArrowBackRoundedIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" aria-label="Move later" disabled={busy || i === value.length - 1} onClick={() => emit(moveImage(value, i, i + 1))}>
                  <ArrowForwardRoundedIcon fontSize="small" />
                </IconButton>
                <Tooltip title={config.enabled ? "Replace with another picture" : "Uploads are not set up"}>
                  <span>
                    <IconButton size="small" aria-label="Replace image" disabled={busy || !config.enabled} onClick={() => chooseReplacement(item)}>
                      <SwapHorizRoundedIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                <IconButton size="small" aria-label="Delete image" disabled={busy} onClick={() => removeItem(i)}>
                  <DeleteOutlineRoundedIcon fontSize="small" />
                </IconButton>
              </div>
              {staged.filter((s) => s.replaceUrl === item.url).map((s) => (
                <div className="ec-ge-replace" key={s.id}>Replacement ready below</div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* ---------- upload area ---------- */}
      {config.loading ? (
        <Typography variant="body2" color="text.secondary">Checking image upload...</Typography>
      ) : !config.enabled ? (
        <Alert severity="info" sx={{ mb: 1.5 }}>
          {config.failed
            ? "Could not check the image upload service. You can still add image links below."
            : "Direct upload is not set up on the server yet (Cloudinary keys missing). You can still add image links below."}
        </Alert>
      ) : (
        <div
          className={`ec-ge-drop ${dragging ? "on" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <CloudUploadRoundedIcon color="primary" />
          <div className="ec-ge-drop-text">
            <strong>Drag pictures here</strong> or choose them from your device
            <small>JPG, PNG or WebP, up to {formatBytes(config.maxFileBytes)} each. {Math.max(capacityLeft, 0)} more allowed.</small>
          </div>
          <div className="ec-ge-drop-buttons">
            <Button variant="contained" size="small" disabled={busy || capacityLeft <= 0} onClick={() => fileInput.current?.click()}>
              Choose images
            </Button>
            <Button variant="outlined" size="small" startIcon={<PhotoCameraRoundedIcon />} disabled={busy || capacityLeft <= 0} onClick={() => cameraInput.current?.click()}>
              Take photo
            </Button>
          </div>
        </div>
      )}

      <input ref={fileInput} type="file" accept={accept} multiple hidden onChange={onPick} data-testid="file-input" />
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={onPick} />
      <input ref={replaceInput} type="file" accept={accept} hidden onChange={onPickReplacement} data-testid="replace-input" />

      {/* ---------- previews before upload ---------- */}
      {staged.length > 0 && (
        <div className="ec-ge-staged" aria-label="Pictures waiting to be uploaded">
          {staged.map((s) => (
            <div className={`ec-ge-staged-card ${s.invalid || s.uploadError ? "bad" : ""}`} key={s.id}>
              <img src={s.preview} alt="Preview" />
              <div className="ec-ge-staged-info">
                <span className="ec-ge-name" title={s.file.name}>{s.file.name}</span>
                <small>{formatBytes(s.file.size)}{s.replaceUrl ? " · replaces an existing image" : ""}</small>
                {(s.invalid || s.uploadError) && <small className="ec-ge-error" role="alert">{s.invalid || s.uploadError}</small>}
                {s.status === "uploading" && <LinearProgress variant="determinate" value={s.progress} sx={{ mt: 0.5 }} />}
              </div>
              <IconButton size="small" aria-label="Remove from upload list" disabled={s.status === "uploading"} onClick={() => unstage(s.id)}>
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </div>
          ))}
          <Button variant="contained" startIcon={<CloudUploadRoundedIcon />} disabled={busy || pendingCount === 0} onClick={uploadAll}>
            {busy ? "Uploading..." : `Upload ${pendingCount} image${pendingCount === 1 ? "" : "s"}`}
          </Button>
        </div>
      )}

      {notice && <Alert severity={notice.severity} sx={{ mt: 1.5 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}

      {/* ---------- links still work ---------- */}
      <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start", mt: 2 }}>
        <TextField
          fullWidth
          size="small"
          label="Or add an image link (https://...)"
          value={linkUrl}
          error={Boolean(linkError)}
          helperText={linkError || " "}
          onChange={(e) => setLinkUrl(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }}
        />
        <Button variant="outlined" onClick={addLink} disabled={busy || value.length >= MAX_IMAGES}>Add</Button>
      </Box>
    </Box>
  );
};

export default GalleryEditor;
