import test from "node:test";
import assert from "node:assert/strict";
import { galleryOf, validateGallery, addImage, removeImage, moveImage, MAX_IMAGES } from "../src/utils/gallery.js";

test("galleryOf prefers the gallery and falls back to the legacy single image", () => {
  assert.deepEqual(galleryOf({ image: "https://a/1.png", images: ["https://a/2.png", "https://a/3.png"] }), ["https://a/2.png", "https://a/3.png"]);
  assert.deepEqual(galleryOf({ image: "https://a/1.png" }), ["https://a/1.png"]);
  assert.deepEqual(galleryOf({ image: "https://a/1.png", images: [] }), ["https://a/1.png"]);
  assert.deepEqual(galleryOf({ image: "" }), []);
  assert.deepEqual(galleryOf(null), []);
});

test("addImage validates, trims and rejects duplicates and overflow", () => {
  assert.equal(addImage([], "  ").error, "Paste an image link first");
  assert.match(addImage([], "ftp://x/y.png").error, /http/);
  assert.match(addImage([], "javascript:alert(1)").error, /http/);
  const one = addImage([], "  https://a/1.png ");
  assert.deepEqual(one.images, ["https://a/1.png"]);
  assert.match(addImage(one.images, "https://a/1.png").error, /already/);
  const full = Array.from({ length: MAX_IMAGES }, (_, i) => `https://a/${i}.png`);
  assert.match(addImage(full, "https://a/new.png").error, /At most/);
});

test("moveImage and removeImage keep order, position 0 is the primary image", () => {
  const list = ["a", "b", "c"];
  assert.deepEqual(moveImage(list, 2, 0), ["c", "a", "b"]);
  assert.deepEqual(moveImage(list, 0, 1), ["b", "a", "c"]);
  assert.deepEqual(moveImage(list, 0, 9), list);
  assert.deepEqual(removeImage(list, 1), ["a", "c"]);
  assert.deepEqual(list, ["a", "b", "c"]);
});

test("validateGallery", () => {
  assert.equal(validateGallery(["https://a/1.png"]), "");
  assert.match(validateGallery(["nope"]), /http/);
  assert.match(validateGallery(Array(MAX_IMAGES + 1).fill("https://a/x.png")), /at most/);
});

import {
  validateImageFile, itemsFromProduct, payloadFromItems, optimizeUrl, srcSetFor, itemFromLink, formatBytes,
} from "../src/utils/gallery.js";

test("validateImageFile checks type, size and emptiness", () => {
  assert.equal(validateImageFile({ type: "image/png", size: 1000 }), "");
  assert.equal(validateImageFile({ type: "image/webp", size: 1000 }), "");
  assert.match(validateImageFile({ type: "image/gif", size: 1000 }), /JPG, PNG or WebP/);
  assert.match(validateImageFile({ type: "application/pdf", size: 1000 }), /JPG, PNG or WebP/);
  assert.match(validateImageFile({ type: "image/png", size: 0 }), /empty/);
  assert.match(validateImageFile({ type: "image/png", size: 6 * 1024 * 1024 }), /Too large.*limit is 5\.0 MB/);
  assert.equal(validateImageFile({ type: "image/png", size: 2048 }, 4096), "");
  assert.match(validateImageFile(null), /No file/);
  assert.equal(formatBytes(2048), "2 KB");
});

test("itemsFromProduct keeps uploaded public ids and marks plain links", () => {
  const product = {
    image: "https://res.cloudinary.com/c/image/upload/v1/skp/a.jpg",
    images: ["https://res.cloudinary.com/c/image/upload/v1/skp/a.jpg", "https://shop.example.com/old.png"],
    imageAssets: [{ url: "https://res.cloudinary.com/c/image/upload/v1/skp/a.jpg", publicId: "skp/a" }],
  };
  assert.deepEqual(itemsFromProduct(product), [
    { url: "https://res.cloudinary.com/c/image/upload/v1/skp/a.jpg", publicId: "skp/a", fresh: false },
    { url: "https://shop.example.com/old.png", publicId: null, fresh: false },
  ]);
  assert.deepEqual(itemsFromProduct({ image: "https://x/y.png" }), [{ url: "https://x/y.png", publicId: null, fresh: false }]);
  assert.deepEqual(itemsFromProduct({}), []);
});

test("payloadFromItems: first image is the main one, only uploaded images are claimed", () => {
  const items = [itemFromLink("https://x/link.png"), { url: "https://res.cloudinary.com/c/image/upload/v1/f/b.jpg", publicId: "f/b", fresh: true }];
  assert.deepEqual(payloadFromItems(items), {
    image: "https://x/link.png",
    images: ["https://x/link.png", "https://res.cloudinary.com/c/image/upload/v1/f/b.jpg"],
    uploadedImages: [{ url: "https://res.cloudinary.com/c/image/upload/v1/f/b.jpg", publicId: "f/b" }],
  });
  assert.deepEqual(payloadFromItems([]), { image: "", images: [], uploadedImages: [] });
  assert.equal(payloadFromItems(moveImage(items, 1, 0)).image, "https://res.cloudinary.com/c/image/upload/v1/f/b.jpg");
});

test("optimizeUrl only rewrites Cloudinary URLs and never twice", () => {
  const u = "https://res.cloudinary.com/mycloud/image/upload/v123/skp-shopping/products/abc.jpg";
  assert.equal(optimizeUrl(u, 800), "https://res.cloudinary.com/mycloud/image/upload/f_auto,q_auto,c_limit,w_800/v123/skp-shopping/products/abc.jpg");
  assert.equal(optimizeUrl("https://shop.example.com/a.png", 800), "https://shop.example.com/a.png");
  const done = optimizeUrl(u, 800);
  assert.equal(optimizeUrl(done, 400), done);
  assert.equal(optimizeUrl(undefined, 800), undefined);
  assert.match(srcSetFor(u), /w_400.* 400w, .*w_800.* 800w, .*w_1200.* 1200w/);
  assert.equal(srcSetFor("https://shop.example.com/a.png"), "");
});
