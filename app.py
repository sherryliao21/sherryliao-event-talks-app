import os
import time
import requests
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Constants
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_DURATION_SECS = 900  # 15 minutes

# In-memory cache
cache = {
    "data": None,
    "last_updated": 0
}

def parse_release_notes_feed(xml_content):
    """
    Parses the Atom XML feed and splits updates by <h3> headers to get granular updates.
    """
    namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
    
    try:
        root = ET.fromstring(xml_content)
    except Exception as e:
        raise ValueError(f"Failed to parse XML structure: {e}")

    entries = root.findall('atom:entry', namespaces)
    parsed_updates = []

    for entry in entries:
        # 1. Parse Date
        title_el = entry.find('atom:title', namespaces)
        date_str = title_el.text.strip() if title_el is not None else "Unknown Date"
        
        # 2. Parse Alternative Link
        link_el = entry.find('atom:link[@rel="alternate"]', namespaces)
        if link_el is None:
            link_el = entry.find('atom:link', namespaces)
        link = link_el.attrib.get('href', '') if link_el is not None else ""
        
        # 3. Parse Content
        content_el = entry.find('atom:content', namespaces)
        content_html = content_el.text if content_el is not None else ""
        
        if not content_html:
            continue
            
        soup = BeautifulSoup(content_html, 'html.parser')
        
        # Split by h3 elements which denote release note categories
        h3s = soup.find_all('h3')
        
        if not h3s:
            # Fallback if there are no H3s (treat entire content as one update)
            parsed_updates.append({
                'id': f"{date_str.replace(' ', '_')}_general",
                'date': date_str,
                'type': 'Update',
                'description_html': str(soup),
                'description_text': soup.get_text().strip(),
                'link': link
            })
        else:
            for i, h3 in enumerate(h3s):
                update_type = h3.get_text().strip()
                
                # Gather sibling tags until next h3
                description_parts = []
                sibling = h3.next_sibling
                while sibling and sibling.name != 'h3':
                    description_parts.append(str(sibling))
                    sibling = sibling.next_sibling
                
                desc_html = "".join(description_parts).strip()
                desc_soup = BeautifulSoup(desc_html, 'html.parser')
                desc_text = desc_soup.get_text().strip()
                
                # Create a unique ID for selection and UI operations
                unique_id = f"{date_str.replace(' ', '_')}_{update_type.lower()}_{i}"
                
                parsed_updates.append({
                    'id': unique_id,
                    'date': date_str,
                    'type': update_type,
                    'description_html': desc_html,
                    'description_text': desc_text,
                    'link': link
                })

    return parsed_updates

def fetch_feed_data(force_refresh=False):
    """
    Fetches XML from Google Cloud feed endpoint and returns parsed JSON data.
    Uses in-memory caching.
    """
    now = time.time()
    
    # Return cache if valid and not forced to refresh
    if not force_refresh and cache["data"] is not None and (now - cache["last_updated"] < CACHE_DURATION_SECS):
        return cache["data"], False

    try:
        # Standard browser headers to avoid request blockings
        headers = {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        
        parsed_data = parse_release_notes_feed(response.content)
        
        # Update cache
        cache["data"] = parsed_data
        cache["last_updated"] = now
        return parsed_data, True
        
    except Exception as e:
        # If fetching fails and we have stale cache, return it with error indication
        if cache["data"] is not None:
            return cache["data"], f"Failed to refresh feed: {str(e)}. Displaying cached data."
        raise e

@app.route('/')
def index():
    """Renders the main page."""
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    """API endpoint to get release notes."""
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    try:
        releases, refetched = fetch_feed_data(force_refresh=force_refresh)
        return jsonify({
            'success': True,
            'refetched': refetched,
            'count': len(releases),
            'timestamp': cache["last_updated"],
            'releases': releases
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    # Flask port 5001 to avoid macOS AirPlay conflict
    app.run(host='0.0.0.0', port=5001, debug=True)
