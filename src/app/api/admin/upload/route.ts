import { route, ok, ApiError } from "@/lib/server/api";
import { storeImage } from "@/lib/server/storage";

/** Generic image upload for admin forms (category / banner / gallery images). Returns the stored URL. */
export const POST = route({ auth: "admin", limit: [60, 600] }, async ({ req }) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "No file received");
  const stored = await storeImage(file);
  return ok(stored, 201);
});
