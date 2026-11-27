
from flask import Flask, render_template, request, jsonify
from werkzeug.utils import secure_filename
from pathlib import Path

app = Flask(__name__)

@app.route("/")
def home():
    return render_template("index.html")

# Storage folders
VIDEO_FOLDER = Path("data/videos")
PHOTO_FOLDER = Path("data/training_photos")

VIDEO_FOLDER.mkdir(parents=True, exist_ok=True)
PHOTO_FOLDER.mkdir(parents=True, exist_ok=True)

app.config["MAX_CONTENT_LENGTH"] = 300 * 1024 * 1024

VIDEO_EXTENSIONS = {"mp4", "mov", "avi", "webm", "mkv"}
IMAGE_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}


def allowed_file(filename, extensions):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in extensions
    )



@app.route("/upload-photo", methods=["POST"])
def upload_photo():

    photos = request.files.getlist("photos")
    label = request.form.get("label", "").strip().upper()

    if not label:
        return jsonify({"error": "Please enter the English translation."}), 400

    if not photos or all(not photo.filename for photo in photos):
        return jsonify({"error": "Please select at least one photo."}), 400

    safe_label = secure_filename(label)

    if not safe_label:
        return jsonify({"error": "Invalid label."}), 400

    saved = 0

    for photo in photos:
        if not photo.filename:
            continue

        if not allowed_file(photo.filename, IMAGE_EXTENSIONS):
            return jsonify({"error": "Use JPG, JPEG, PNG or WEBP images."}), 400

        safe_filename = secure_filename(photo.filename)
        destination = PHOTO_FOLDER / f"{safe_label}_{safe_filename}"

        if destination.exists():
            continue

        photo.save(destination)
        saved += 1

    return jsonify({
        "message": f"Successfully saved {saved} training photo(s) for {safe_label}."
    })



@app.route("/training")
def training():
    return render_template("training.html")


if __name__ == "__main__":
    app.run(debug=True)
