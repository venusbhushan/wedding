import assert from "node:assert/strict";
import { test } from "node:test";
import { readDrivePhotos } from "../api/drive-photos.js";

test("the public Drive album supplies image URLs without exposing filenames", () => {
  const link = (id, mime) => `<a href="https://drive.google.com/file/d/${id}/view?usp=drive_web&amp;resourcekey=0-key"><img src="https://drive-thirdparty.googleusercontent.com/16/type/${mime}"/><div>private-filename</div></a>`;
  const photos = readDrivePhotos('<div class="flip-entries">' + link("id-one", "image/jpeg") +
    link("id-two", "application/pdf") + link("id-one", "image/jpeg") + "</div>");
  assert.deepEqual(photos, [{
    id: "id-one",
    preview: "https://drive.google.com/thumbnail?id=id-one&resourcekey=0-key&sz=w720",
    full: "https://drive.google.com/thumbnail?id=id-one&resourcekey=0-key&sz=w2000",
  }]);
});

test("empty albums and Drive sign-in responses are handled differently", () => {
  assert.deepEqual(readDrivePhotos('<div class="flip-entries"></div>'), []);
  assert.throws(() => readDrivePhotos('<form>Sign in</form>'), /did not return an album/);
});
