from flask import Flask, request, jsonify
from flask_cors import CORS
from deepface import DeepFace
import base64
import tempfile
import os

app = Flask(__name__)
CORS(app)

@app.route("/", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.get_json()
    img_data = data.get("img", "")
    actions = data.get("actions", ["emotion"])
    enforce = data.get("enforce_detection", False)

    # Handle base64 data URI
    if img_data.startswith("data:"):
        img_data = img_data.split(",", 1)[1]

    # Write to temp file for DeepFace
    with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as f:
        f.write(base64.b64decode(img_data))
        tmp_path = f.name

    try:
        results = DeepFace.analyze(
            img_path=tmp_path,
            actions=actions,
            enforce_detection=enforce,
        )
        return jsonify(results)
    except Exception as e:
        return jsonify({"error": str(e)}), 400
    finally:
        os.unlink(tmp_path)

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5050))
    print(f"DeepFace server starting on http://0.0.0.0:{port}")
    app.run(host="0.0.0.0", port=port)
