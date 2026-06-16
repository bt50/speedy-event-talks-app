"""
BigQuery Release Notes Viewer
Flask application that fetches and displays BigQuery release notes
from the official Google Cloud Atom feed.
"""

import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify
import requests

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
ATOM_NS = "{http://www.w3.org/2005/Atom}"


def fetch_release_notes():
    """Fetch and parse the BigQuery release notes Atom feed."""
    response = requests.get(FEED_URL, timeout=15)
    response.raise_for_status()

    root = ET.fromstring(response.content)
    entries = []

    for entry in root.findall(f"{ATOM_NS}entry"):
        title = entry.findtext(f"{ATOM_NS}title", default="")
        entry_id = entry.findtext(f"{ATOM_NS}id", default="")
        updated = entry.findtext(f"{ATOM_NS}updated", default="")
        link_el = entry.find(f"{ATOM_NS}link[@rel='alternate']")
        link = link_el.get("href", "") if link_el is not None else ""
        content = entry.findtext(f"{ATOM_NS}content", default="")

        entries.append({
            "title": title,
            "id": entry_id,
            "updated": updated,
            "link": link,
            "content": content,
        })

    return entries


@app.route("/")
def index():
    """Serve the main page."""
    return render_template("index.html")


@app.route("/api/releases")
def api_releases():
    """API endpoint that returns release notes as JSON."""
    try:
        entries = fetch_release_notes()
        return jsonify({"status": "ok", "entries": entries})
    except requests.RequestException as exc:
        return jsonify({"status": "error", "message": str(exc)}), 502
    except ET.ParseError as exc:
        return jsonify({"status": "error", "message": f"XML parse error: {exc}"}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)
