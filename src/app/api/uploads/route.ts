import { NextResponse } from "next/server";
import { requireActionAuth } from "@/lib/permissions/roles";
import {
  isCloudinaryConfigured,
  uploadPdfToCloudinary,
  validatePdfBuffer,
} from "@/lib/cloudinary/cloudinary";

export async function POST(request: Request) {
  try {
    const { profile } = await requireActionAuth([
      "admin",
      "professor",
      "student",
    ]);

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        {
          error:
            "Cloudinary is not configured yet. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.local to enable PDF file uploads.",
          code: "CLOUDINARY_UNCONFIGURED",
        },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const purpose = String(formData.get("purpose") ?? "submission");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No file provided in upload request." },
        { status: 400 }
      );
    }

    if (purpose === "assignment-reference" && profile.role === "student") {
      return NextResponse.json(
        { error: "Forbidden: Students cannot upload assignment references." },
        { status: 403 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const validation = validatePdfBuffer(buffer, file.type, file.name);

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const folder =
      purpose === "assignment-reference"
        ? `assignments/${profile.id}`
        : `submissions/${profile.id}`;

    const uploaded = await uploadPdfToCloudinary(buffer, folder, file.name);

    return NextResponse.json({
      url: uploaded.url,
      publicId: uploaded.publicId,
      fileName: file.name,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to process file upload.";
    const status = message.startsWith("Unauthorized")
      ? 401
      : message.startsWith("Forbidden")
        ? 403
        : message.includes("not configured")
          ? 503
          : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
