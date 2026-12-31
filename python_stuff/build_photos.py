import argparse
import hashlib
import io
import json
import os
from datetime import datetime
from typing import Any, Dict, List, Tuple

import imagehash
import pillow_heif
from PIL import Image
from PIL.ExifTags import TAGS

from utils import convert_heic_to_jpeg
from utils import create_video_thumbnail
from utils import generate_blurhash
from utils import get_exif_date
from utils import get_video_metadata
from utils import optimize_video
from utils import validate_image_file
from utils import validate_video_file

# File paths
PHOTOS_DIR = "../dog_images"
OUT_DIR = "../photos"

# Supported file extensions
IMAGE_EXTENSIONS = (".jpg", ".jpeg", ".png", ".heic", ".heif")
VIDEO_EXTENSIONS = (".mp4", ".mov", ".avi", ".m4v")
SKIP_FILES = (".ds_store", "thumbs.db")

# Format conversion settings
CONVERT_HEIC = True  # Convert HEIC to JPEG
WEB_IMAGE_FORMAT = "WEBP"  # Target format for web images
WEB_IMAGE_QUALITY = 75  # Quality for web images (reduced from 85)
SKIP_VIDEO_THUMBNAILS = False  # Skip video thumbnail creation

# Image optimization settings
IMAGE_SIZES = {
    "small": (480, 320),
    "medium": (800, 600),
    "large": (1600, 1200),
}
MAIN_IMAGE_FORMAT = "WEBP"  # Modern format for better compression
MAIN_IMAGE_QUALITY = 75  # Reduced quality for better compression (was 85)

# Maximum file size and duration limits
MAX_VIDEO_SIZE_MB = 10  # Maximum video size in MB
MAX_VIDEO_DURATION_SECONDS = 5  # Maximum video duration in seconds


def create_thumbnail(file_path):
    """Create a thumbnail for an image or video"""
    # Smaller thumbnail dimensions - aligned with display size
    THUMBNAIL_SIZE = (80, 100)
    THUMBNAIL_QUALITY = 70  # Lower quality is fine for small thumbnails
    THUMBNAIL_FORMAT = "WEBP"  # WebP format for better compression

    if any(file_path.lower().endswith(ext) for ext in VIDEO_EXTENSIONS):
        if SKIP_VIDEO_THUMBNAILS:
            print("Skipping video thumbnail (disabled)")
            return None
        return create_video_thumbnail(file_path, size=THUMBNAIL_SIZE)
    elif file_path.lower().endswith((".heic", ".heif")) and CONVERT_HEIC:
        # Convert HEIC to JPEG first, then create thumbnail
        jpeg_buffer = convert_heic_to_jpeg(file_path, WEB_IMAGE_QUALITY)
        if jpeg_buffer:
            try:
                image = Image.open(jpeg_buffer)
                # Apply orientation correction
                image = apply_exif_orientation(image)
                image.thumbnail(THUMBNAIL_SIZE)
                thumbnail_buffer = io.BytesIO()
                image.save(thumbnail_buffer, format=THUMBNAIL_FORMAT, quality=THUMBNAIL_QUALITY)
                thumbnail_buffer.seek(0)
                return thumbnail_buffer
            except Exception as e:
                print(f"Error creating thumbnail from HEIC {file_path}: {e}")
                return None
        return None
    else:
        try:
            image = Image.open(file_path)
            # Apply orientation correction
            image = apply_exif_orientation(image)
            image.thumbnail(THUMBNAIL_SIZE)
            thumbnail_buffer = io.BytesIO()
            # Save as WebP for better compression and web compatibility
            if image.format == "PNG" and image.mode == "RGBA":
                # For transparent images, WebP also supports transparency
                image.save(thumbnail_buffer, format=THUMBNAIL_FORMAT)
            else:
                image.save(
                    thumbnail_buffer, format=THUMBNAIL_FORMAT, quality=THUMBNAIL_QUALITY
                )
            thumbnail_buffer.seek(0)
            return thumbnail_buffer
        except Exception as e:
            print(f"Error creating thumbnail for {file_path}: {e}")
            return None


def apply_exif_orientation(image):
    """Apply the EXIF orientation to the image"""
    try:
        exif = image._getexif()
        if exif is None:
            return image

        orientation_key = next((key for key, value in TAGS.items() if value == 'Orientation'), None)
        if orientation_key is None or orientation_key not in exif:
            return image

        orientation = exif[orientation_key]

        # Orientation values and their corresponding transformations:
        # 1: Normal (no rotation, no flip)
        # 2: Mirrored horizontally
        # 3: Rotated 180 degrees
        # 4: Mirrored vertically
        # 5: Mirrored horizontally and rotated 90 degrees counter-clockwise
        # 6: Rotated 90 degrees counter-clockwise
        # 7: Mirrored horizontally and rotated 90 degrees clockwise
        # 8: Rotated 90 degrees clockwise

        if orientation == 1:
            return image
        elif orientation == 2:
            return image.transpose(Image.FLIP_LEFT_RIGHT)
        elif orientation == 3:
            return image.transpose(Image.ROTATE_180)
        elif orientation == 4:
            return image.transpose(Image.FLIP_TOP_BOTTOM)
        elif orientation == 5:
            return image.transpose(Image.FLIP_LEFT_RIGHT).transpose(Image.ROTATE_90)
        elif orientation == 6:
            return image.transpose(Image.ROTATE_270)
        elif orientation == 7:
            return image.transpose(Image.FLIP_LEFT_RIGHT).transpose(Image.ROTATE_270)
        elif orientation == 8:
            return image.transpose(Image.ROTATE_90)
        return image
    except Exception as e:
        print(f"Error applying EXIF orientation: {e}")
        return image


def write_output(out_dir: str, relative_path: str, buffer: io.BytesIO) -> bool:
    """Write a buffer to the output folder unless the file already exists."""
    path = os.path.join(out_dir, relative_path)
    if os.path.exists(path):
        return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(buffer.getbuffer())
    return True


def process_file(file_path: str, out_dir: str, dry_run: bool = False) -> Dict[str, Any]:
    """Process a single media file into the output folder."""
    file_name = os.path.basename(file_path)
    file_lower = file_name.lower()
    result = {
        "file_path": file_path,
        "file_name": file_name,
        "file_size": 0,
        "success": False,
        "error": None,
    }

    # Validate file exists
    if not os.path.exists(file_path):
        result["error"] = f"File not found: {file_path}"
        return result

    # Get file size only after confirming it exists
    file_size = os.path.getsize(file_path)
    result["file_size"] = file_size

    try:
        # Get full datetime from metadata
        try:
            date_obj = get_exif_date(file_path, VIDEO_EXTENSIONS, IMAGE_EXTENSIONS)
            year, month = date_obj.year, date_obj.month
            # Also store full timestamp for later use
            timestamp = date_obj.isoformat()
        except Exception as e:
            result["error"] = f"Error getting date: {e}"
            return result

        # Generate a unique filename based on content hash
        with open(file_path, "rb") as f:
            file_hash = hashlib.md5(f.read()).hexdigest()[:10]

        # Process based on file type
        is_heic = any(file_lower.endswith(ext) for ext in (".heic", ".heif"))
        is_video = any(file_lower.endswith(ext) for ext in VIDEO_EXTENSIONS)

        if is_video:
            media_key = f"media/{year}/{month:02d}/{file_hash}.mp4"
            expected_media_keys = [media_key]
        else:
            media_key = f"media/{year}/{month:02d}/{file_hash}_large.webp"
            expected_media_keys = [
                f"media/{year}/{month:02d}/{file_hash}_{size_name}.webp"
                for size_name in IMAGE_SIZES
            ]

        thumbnail_key = f"thumbnails/{year}/{month:02d}/{file_hash}.webp"
        expected_outputs = list(expected_media_keys)
        if not (is_video and SKIP_VIDEO_THUMBNAILS):
            expected_outputs.append(thumbnail_key)

        if not dry_run and all(
            os.path.exists(os.path.join(out_dir, relative_path))
            for relative_path in expected_outputs
        ):
            result["timestamp"] = timestamp
            result["media_key"] = media_key
            result["year"] = year
            result["month"] = month
            result["skipped"] = True
            result["success"] = True
            return result

        # Validate video files before processing
        if is_video:
            is_valid, validation_msg = validate_video_file(file_path)

            # Check if video exceeds size or duration limits
            if is_valid:
                duration, size_mb = get_video_metadata(file_path)
                if duration is not None and duration > MAX_VIDEO_DURATION_SECONDS:
                    is_valid = False
                    validation_msg = f"Video too long: {duration:.2f}s (max {MAX_VIDEO_DURATION_SECONDS}s)"

                if size_mb is not None and size_mb > MAX_VIDEO_SIZE_MB:
                    is_valid = False
                    validation_msg = f"Video too large: {size_mb:.2f}MB (max {MAX_VIDEO_SIZE_MB}MB)"

            if not is_valid:
                result["error"] = f"Invalid video: {validation_msg}"
                return result

        # Validate image files
        elif not is_video:
            # Validate non-HEIC images (HEIC gets special handling during conversion)
            if not is_heic:
                is_valid_img, img_msg = validate_image_file(file_path)
                if not is_valid_img:
                    result["error"] = f"Invalid image: {img_msg}"
                    return result

        # Initialize blurhash
        blur_hash = None

        # MAIN MEDIA OUTPUT - Process based on file type
        media_sizes = {}
        media_dimensions = {}

        if is_video:
            # For videos, optimize and write
            optimized_buffer = optimize_video(file_path)
            if optimized_buffer:
                if not dry_run:
                    write_output(out_dir, media_key, optimized_buffer)
            else:
                result["error"] = "Failed to optimize video"
                return result
        else:
            # For images, create optimized version in multiple sizes
            size_buffers, size_dims = create_main_image(file_path)
            if size_buffers:
                for size_name, buffer in size_buffers.items():
                    current_key = f"media/{year}/{month:02d}/{file_hash}_{size_name}.webp"
                    media_sizes[size_name] = current_key
                    media_dimensions[size_name] = size_dims[size_name]

                    if not dry_run:
                        write_output(out_dir, current_key, buffer)

                # Generate BlurHash from the large buffer
                large_buffer = size_buffers.get("large")
                if large_buffer:
                    large_buffer.seek(0)
                    blur_hash = generate_blurhash(large_buffer)
                    large_buffer.seek(0)
            else:
                result["error"] = "Failed to create optimized images"
                return result

        # Create and write thumbnail
        thumb_buffer = create_thumbnail(file_path)
        if thumb_buffer:
            # If we didn't get a blurhash from the main image (e.g. video),
            # try to get it from the thumbnail
            if not blur_hash:
                thumb_buffer.seek(0)
                blur_hash = generate_blurhash(thumb_buffer)
                thumb_buffer.seek(0)

            if not dry_run:
                write_output(out_dir, thumbnail_key, thumb_buffer)
        elif not (is_video and SKIP_VIDEO_THUMBNAILS):
            result["error"] = "Thumbnail creation failed"
            return result

        # Add timestamp to the result for manifest generation later
        result["timestamp"] = timestamp
        result["media_key"] = media_key
        result["media_sizes"] = media_sizes
        result["media_dimensions"] = media_dimensions
        result["year"] = year
        result["month"] = month
        result["blur_hash"] = blur_hash
        result["skipped"] = False

        result["success"] = True
        return result

    except Exception as e:
        result["error"] = f"Error: {e.__class__.__name__}: {e}"
        return result


def load_metadata(out_dir: str) -> Dict[str, Any]:
    metadata_path = os.path.join(out_dir, "metadata.json")
    try:
        with open(metadata_path, "r") as f:
            metadata = json.load(f)
        if isinstance(metadata, dict) and isinstance(metadata.get("files"), dict):
            return metadata
    except Exception:
        pass
    return {"files": {}}


def save_metadata(out_dir: str, metadata: Dict[str, Any]) -> None:
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)


def generate_manifest(out_dir: str) -> bool:
    """
    Generate a manifest.json file containing metadata for all photos in the output folder.
    """
    print("Generating manifest file...")

    try:
        metadata = load_metadata(out_dir)

        # List all files in media/
        objects = []
        media_root = os.path.join(out_dir, "media")
        if os.path.isdir(media_root):
            for root, _, files in os.walk(media_root):
                for file_name in files:
                    full_path = os.path.join(root, file_name)
                    relative_path = os.path.relpath(full_path, out_dir).replace(os.sep, "/")
                    objects.append((relative_path, os.path.getsize(full_path)))
        objects.sort(key=lambda item: item[0])

        # Group objects by content hash (the part before the size suffix)
        photo_entries = {}

        for object_name, object_size in objects:
            path_parts = object_name.split("/")
            if len(path_parts) < 4:
                continue

            year = int(path_parts[1])
            month = int(path_parts[2])
            full_filename = path_parts[3]

            # Determine base filename and size if applicable
            # Example: hash123_small.webp -> base: hash123, size: small
            # Example: hash456.mp4 -> base: hash456, size: None
            size_suffix = None
            base_id = full_filename

            if "_" in full_filename:
                base_id = full_filename.rsplit("_", 1)[0]
                suffix_part = full_filename.rsplit("_", 1)[1]
                if "." in suffix_part:
                    size_suffix = suffix_part.split(".")[0]
            elif "." in full_filename:
                base_id = full_filename.split(".")[0]

            # Unique key for grouping: media/YEAR/MONTH/BASE_ID
            group_key = f"media/{year}/{month:02d}/{base_id}"

            if group_key not in photo_entries:
                photo_entries[group_key] = {
                    "id": group_key,
                    "year": year,
                    "month": month,
                    "filename": full_filename,  # Will be replaced by primary
                    "path": object_name,        # Will be replaced by primary
                    "sizes": {},
                    "dimensions": {},
                    "timestamp": None,
                    "blur_hash": None,
                    "size": 0,
                }

            entry = photo_entries[group_key]

            # If it has a size suffix, add to sizes dict
            if size_suffix:
                entry["sizes"][size_suffix] = object_name
                # Use 'large' as the primary path if available
                if size_suffix == "large":
                    entry["path"] = object_name
                    entry["filename"] = full_filename
            else:
                # Video or unsized image
                entry["path"] = object_name
                entry["filename"] = full_filename

            # Cumulative size
            entry["size"] += object_size

            # Merge metadata if available
            # Try to match by this object's name OR the group's primary path
            meta = metadata.get("files", {}).get(object_name)
            if meta:
                if meta.get("timestamp"): entry["timestamp"] = meta["timestamp"]
                if meta.get("blur_hash"): entry["blur_hash"] = meta["blur_hash"]
                if meta.get("media_sizes"): entry["sizes"].update(meta["media_sizes"])
                if meta.get("media_dimensions"): entry["dimensions"].update(meta["media_dimensions"])

        # Final pass to clean up and ensure all have timestamps
        final_photos = []
        for group_key, entry in photo_entries.items():
            # If no timestamp yet, try to find in any of the sizes metadata
            if not entry["timestamp"]:
                for size_path in entry["sizes"].values():
                    meta = metadata.get("files", {}).get(size_path)
                    if meta and meta.get("timestamp"):
                        entry["timestamp"] = meta["timestamp"]
                        if not entry["blur_hash"]: entry["blur_hash"] = meta.get("blur_hash")
                        break

            final_photos.append(entry)

        # Sort photos by timestamp
        final_photos.sort(key=lambda p: (
            p["timestamp"] if p["timestamp"] else f"{p['year']}-{p['month']:02d}-01T00:00:00",
            p["year"],
            p["month"],
            p["id"],
        ))

        # Generate timeline data
        year_counts = {}
        for photo in final_photos:
            year = photo["year"]
            year_counts[year] = year_counts.get(year, 0) + 1

        timeline = [{"year": year, "count": count} for year, count in year_counts.items()]
        timeline.sort(key=lambda x: x["year"])

        # Create the manifest
        manifest = {
            "photos": final_photos,
            "timeline": timeline,
            "generated_at": datetime.now().isoformat(),
            "total_photos": len(final_photos),
        }

        # Save manifest
        os.makedirs(out_dir, exist_ok=True)
        with open(os.path.join(out_dir, "manifest.json"), "w") as f:
            json.dump(manifest, f, indent=2)

        print(f"✓ Manifest written with {len(final_photos)} photos")
        return True

    except Exception as e:
        print(f"Error generating manifest: {e}")
        import traceback
        traceback.print_exc()
        return False


def build_photos(photos_dir: str, out_dir: str, dry_run=False, dedupe=False, threshold=5, skip_invalid=True):
    """Build photos and videos into a folder with year/month structure."""
    if dry_run:
        print(f"DRY RUN: Testing media processing from {photos_dir} (no files will be written)")
    else:
        print(f"Building media from {photos_dir} into {out_dir}")

    # Collect all eligible files
    eligible_files = []
    out_real = os.path.realpath(out_dir)
    for root, dirs, files in os.walk(photos_dir):
        dirs[:] = [
            directory for directory in dirs
            if os.path.realpath(os.path.join(root, directory)) != out_real
        ]
        for file in files:
            file_lower = file.lower()
            if (
                any(file_lower.endswith(ext) for ext in IMAGE_EXTENSIONS)
                or any(file_lower.endswith(ext) for ext in VIDEO_EXTENSIONS)
            ) and not any(file_lower.endswith(skip) for skip in SKIP_FILES):
                eligible_files.append(os.path.join(root, file))

    # Apply deduplication if enabled
    if dedupe:
        print(f"Applying deduplication with threshold {threshold}...")

        # Separate images and videos
        image_files = [f for f in eligible_files if any(f.lower().endswith(ext) for ext in IMAGE_EXTENSIONS)]
        video_files = [f for f in eligible_files if any(f.lower().endswith(ext) for ext in VIDEO_EXTENSIONS)]

        # Only deduplicate images, keep all videos
        unique_images = filter_duplicates(image_files, threshold, skip_invalid)

        # Record original count for reporting
        original_count = len(eligible_files)

        # Combine unique images with all videos
        eligible_files = unique_images + video_files

        print(f"After deduplication: {len(eligible_files)} of {original_count} files will be processed")

    total_files = len(eligible_files)
    if total_files == 0:
        print("No media files found to process")

    results = []
    error_files = []

    for file_path in eligible_files:
        result = process_file(file_path, out_dir, dry_run)
        results.append(result)

        if result.get("error"):
            error_files.append((file_path, result["error"]))
        if result.get("skipped"):
            print(f"Skipping existing output: {os.path.basename(file_path)}")

    # Calculate success statistics
    success_count = sum(1 for r in results if r.get("success", False))
    skipped_count = sum(1 for r in results if r.get("skipped", False))
    processed_count = success_count - skipped_count
    processed_size = sum(r.get("file_size", 0) for r in results if r.get("success", False) and not r.get("skipped", False))

    if dry_run:
        print(f"Dry run completed: Successfully processed {success_count} of {total_files} media files")
    else:
        print(f"Built {processed_count} and skipped {skipped_count} of {total_files} media files")
        print(f"Total input data processed: {processed_size / (1024*1024):.2f} MB")

    # Report errors
    if error_files:
        print(f"\nFound {len(error_files)} files with errors:")
        for path, error in error_files:
            print(f"  - {os.path.basename(path)}: {error}")
    else:
        print("No errors found. All files processed successfully.")

    if dry_run:
        return

    # Store detailed metadata for built files to allow proper sorting
    metadata = load_metadata(out_dir)
    metadata_changed = False
    for result in results:
        if result.get("success") and not result.get("skipped") and result.get("media_key") and result.get("timestamp"):
            metadata["files"][result["media_key"]] = {
                "timestamp": result["timestamp"],
                "year": result["year"],
                "month": result["month"],
                "blur_hash": result.get("blur_hash"),
                "media_sizes": result.get("media_sizes", {}),
                "media_dimensions": result.get("media_dimensions", {}),
            }
            metadata_changed = True

    if metadata_changed:
        save_metadata(out_dir, metadata)
        print("✓ Detailed metadata saved")

    generate_manifest(out_dir)


def filter_duplicates(image_files: List[str], threshold: int = 5, skip_invalid: bool = True) -> List[str]:
    """
    Filter out duplicate images using perceptual hashing.
    """
    print(f"Finding duplicate images with threshold {threshold}...")

    if not image_files:
        return []

    print("Computing image hashes...")
    hash_dict = {}
    failed_files = []

    for file_path in image_files:
        result = compute_image_hash(file_path)
        if result is None:
            failed_files.append(file_path)
            continue
        img_path, h_str = result
        if h_str not in hash_dict:
            hash_dict[h_str] = []
        hash_dict[h_str].append(img_path)

    if not hash_dict:
        print("No valid image hashes found. Returning all files as unique.")
        return image_files

    # Find all groups of similar images
    similar_images = []
    processed_hashes = set()

    for h1_str, img_list1 in hash_dict.items():
        if h1_str in processed_hashes:
            continue

        current_group = set(img_list1)
        processed_hashes.add(h1_str)

        try:
            h1 = imagehash.hex_to_hash(h1_str)

            # Find all similar hashes
            for h2_str, img_list2 in hash_dict.items():
                if h2_str in processed_hashes or h2_str == h1_str:
                    continue

                try:
                    h2 = imagehash.hex_to_hash(h2_str)
                    if h1 - h2 <= threshold:
                        current_group.update(img_list2)
                        processed_hashes.add(h2_str)
                except Exception as e:
                    print(f"Error comparing hashes {h1_str} and {h2_str}: {e}")
                    continue

            if current_group:
                similar_images.append(list(current_group))
        except Exception as e:
            print(f"Error processing hash {h1_str}: {e}")
            continue

    # Create a set for tracking unique images to keep
    unique_images = set()

    # For each group, keep the oldest image
    for group in similar_images:
        if group:
            try:
                # Sort by creation time (oldest first)
                group.sort(key=lambda x: os.path.getctime(x))
                # Add the first (oldest) image to the unique set
                unique_images.add(group[0])
            except Exception as e:
                print(f"Error sorting group by creation time: {e}")
                # If sorting fails, just add the first one
                unique_images.add(group[0])

    # Also add images that have no duplicates (singleton groups)
    for h_str, img_list in hash_dict.items():
        if len(img_list) == 1 and not any(img_list[0] in group for group in similar_images if len(group) > 1):
            unique_images.add(img_list[0])

    # Add files that failed hashing based on skip_invalid flag
    if not skip_invalid:
        for file_path in failed_files:
            unique_images.add(file_path)
    else:
        print(f"Skipping {len(failed_files)} invalid/problematic images")

    # Print statistics
    total_images = len(image_files)
    unique_count = len(unique_images)
    duplicate_count = total_images - unique_count - (len(failed_files) if skip_invalid else 0)
    failed_count = len(failed_files)

    print(f"Deduplication: Found {total_images} total images")
    print(f"Deduplication: Successfully hashed {total_images - failed_count} images")
    print(f"Deduplication: Failed to hash {failed_count} images ({('skipping them' if skip_invalid else 'treating as unique')})")
    print(f"Deduplication: Keeping {unique_count} unique images")
    print(f"Deduplication: Filtered out {duplicate_count} duplicate images")

    return list(unique_images)


def compute_image_hash(img_path):
    """Compute perceptual hash for a single image."""
    try:
        # Register HEIF/HEIC opener
        pillow_heif.register_heif_opener()

        # For HEIC files, convert to JPEG first
        if img_path.lower().endswith(('.heic', '.heif')):
            try:
                with Image.open(img_path) as img:
                    h = imagehash.phash(img)
                    return str(img_path), str(h)
            except Exception as e:
                print(f"Error processing HEIC {img_path}: {e}")
                return None
        else:
            # For regular images
            img = Image.open(img_path)
            h = imagehash.phash(img)
            return str(img_path), str(h)
    except Exception as e:
        print(f"Error processing {img_path}: {e}")
        return None


def create_main_image(file_path: str) -> Tuple[Dict[str, io.BytesIO], Dict[str, Tuple[int, int]]]:
    """Create optimized versions of an image in multiple sizes and return their dimensions"""
    if file_path.lower().endswith((".heic", ".heif")) and CONVERT_HEIC:
        # Convert HEIC to intermediate format first
        jpeg_buffer = convert_heic_to_jpeg(file_path, WEB_IMAGE_QUALITY)
        if jpeg_buffer:
            try:
                base_image = Image.open(jpeg_buffer)
                # Apply orientation correction
                base_image = apply_exif_orientation(base_image)
            except Exception as e:
                print(f"Error creating main image from HEIC {file_path}: {e}")
                return {}, {}
        else:
            return {}, {}
    else:
        try:
            base_image = Image.open(file_path)
            # Apply orientation correction
            base_image = apply_exif_orientation(base_image)
        except Exception as e:
            print(f"Error opening image {file_path}: {e}")
            return {}, {}

    buffers = {}
    dimensions = {}
    try:
        # Get original dimensions
        orig_width, orig_height = base_image.size

        for size_name, max_size in IMAGE_SIZES.items():
            max_w, max_h = max_size

            # Calculate scaling factor to fit within max_w and max_h
            # while preserving aspect ratio
            ratio = min(max_w / orig_width, max_h / orig_height)

            # Don't upscale
            if ratio >= 1.0:
                new_width, new_height = orig_width, orig_height
            else:
                new_width = int(orig_width * ratio)
                new_height = int(orig_height * ratio)

            # Create copy and resize
            image = base_image.copy()
            image = image.resize((new_width, new_height), Image.Resampling.LANCZOS)

            # Save as WebP
            buffer = io.BytesIO()
            if image.mode == "RGBA":
                image.save(buffer, format=MAIN_IMAGE_FORMAT, lossless=True)
            else:
                image.save(buffer, format=MAIN_IMAGE_FORMAT, quality=MAIN_IMAGE_QUALITY, method=6)

            buffer.seek(0)
            buffers[size_name] = buffer
            dimensions[size_name] = (new_width, new_height)

        return buffers, dimensions
    except Exception as e:
        print(f"Error processing main image for {file_path}: {e}")
        return {}, {}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Build photos into a folder with organization"
    )
    parser.add_argument(
        "--dir", type=str, default=PHOTOS_DIR, help="Directory containing photos"
    )
    parser.add_argument(
        "--out", type=str, default=OUT_DIR, help="Output folder"
    )
    parser.add_argument(
        "--skip-video-thumbnails",
        action="store_true",
        help="Skip video thumbnail creation",
    )
    parser.add_argument(
        "--manifest-only",
        action="store_true",
        help="Only generate manifest without processing photos",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Test processing without writing files (identify problem files)",
    )
    parser.add_argument(
        "--dedupe",
        action="store_true",
        help="Apply deduplication to images",
    )
    parser.add_argument(
        "--threshold",
        type=int,
        default=5,
        help="Deduplication threshold for perceptual hashing",
    )
    parser.add_argument(
        "--include-invalid",
        action="store_true",
        help="Include invalid/problematic files (not recommended)",
    )
    args = parser.parse_args()

    # Set global options from command line
    SKIP_VIDEO_THUMBNAILS = args.skip_video_thumbnails

    # Build photos or just generate manifest
    if args.manifest_only:
        generate_manifest(args.out)
    else:
        build_photos(args.dir, args.out, dry_run=args.dry_run, dedupe=args.dedupe, threshold=args.threshold, skip_invalid=not args.include_invalid)
