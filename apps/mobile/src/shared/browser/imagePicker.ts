import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";

/** Native uses the locked Expo picker. Browser validates before decoding and
 * always resolves cancellation, including browsers without a cancel event. */
export function chooseImage(
  options: ImagePicker.ImagePickerOptions,
): Promise<ImagePicker.ImagePickerResult> {
  if (Platform.OS !== "web")
    return ImagePicker.launchImageLibraryAsync(options);
  if (typeof document === "undefined" || typeof FileReader === "undefined") {
    return Promise.reject(
      new Error(
        "Image selection is unavailable in this browser. Use a preset avatar or synthetic fixture.",
      ),
    );
  }
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp";
    input.hidden = true;
    input.setAttribute("data-testid", "file-input");
    document.body.appendChild(input);
    let reading = false,
      settled = false;
    let focusTimer: ReturnType<typeof setTimeout> | undefined;
    const finish = (result?: ImagePicker.ImagePickerResult, error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(focusTimer);
      window.removeEventListener("focus", onFocus);
      input.remove();
      error
        ? reject(error)
        : resolve(result || { canceled: true, assets: null });
    };
    const onFocus = () => {
      focusTimer = setTimeout(() => {
        if (!reading && !input.files?.length) finish();
      }, 1000);
    };
    window.addEventListener("focus", onFocus);
    input.addEventListener("cancel", () => finish(), { once: true });
    input.addEventListener(
      "change",
      () => {
        const file = input.files?.[0];
        if (!file) {
          finish();
          return;
        }
        reading = true;
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          finish(
            undefined,
            new Error(
              "This browser supports JPEG, PNG or WebP images. Convert HEIC or other formats first.",
            ),
          );
          return;
        }
        if (file.size > 5 * 1024 * 1024) {
          finish(undefined, new Error("Choose an image smaller than 5 MB."));
          return;
        }
        const reader = new FileReader();
        reader.onerror = () =>
          finish(
            undefined,
            new Error("The selected image could not be read. Choose it again."),
          );
        reader.onload = () => {
          const uri = String(reader.result),
            image = new window.Image();
          const timer = setTimeout(() => {
            image.src = "";
            finish(
              undefined,
              new Error(
                "Image preview timed out. Choose a smaller image and retry.",
              ),
            );
          }, 10000);
          image.onerror = () => {
            clearTimeout(timer);
            finish(
              undefined,
              new Error(
                "This image cannot be previewed. Choose a valid JPEG, PNG or WebP.",
              ),
            );
          };
          image.onload = () => {
            clearTimeout(timer);
            finish({
              canceled: false,
              assets: [
                {
                  uri,
                  width: image.naturalWidth,
                  height: image.naturalHeight,
                  fileName: file.name,
                  fileSize: file.size,
                  mimeType: file.type,
                  type: "image",
                  ...(options.base64 ? { base64: uri.split(",")[1] } : {}),
                },
              ],
            });
          };
          image.src = uri;
        };
        reader.readAsDataURL(file);
      },
      { once: true },
    );
    // Must stay synchronous in the user's touch/click event for browser permissions.
    input.click();
  });
}

export const imageSelectionError = (error: unknown, fallback: string) =>
  error instanceof Error && Platform.OS === "web" ? error.message : fallback;
