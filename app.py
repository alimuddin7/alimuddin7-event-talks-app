import subprocess
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    try:
        # Fetch XML content using curl via subprocess to bypass macOS Python socket hang issues
        cmd = [
            "curl", 
            "-s", 
            "-L", 
            "-H", "User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
            FEED_URL
        ]
        result = subprocess.run(cmd, capture_output=True, check=True)
        xml_data = result.stdout
        
        root = ET.fromstring(xml_data)
        
        # Atom Namespace
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry in root.findall('atom:entry', ns):
            title = entry.find('atom:title', ns)
            id_val = entry.find('atom:id', ns)
            updated = entry.find('atom:updated', ns)
            
            # Find alternate link
            link_url = ""
            for link in entry.findall('atom:link', ns):
                if link.get('rel') == 'alternate' or not link.get('rel'):
                    link_url = link.get('href', '')
                    break
                    
            content = entry.find('atom:content', ns)
            
            entries.append({
                'title': title.text if title is not None else '',
                'id': id_val.text if id_val is not None else '',
                'updated': updated.text if updated is not None else '',
                'link': link_url,
                'content': content.text if content is not None else ''
            })
            
        return {'status': 'success', 'entries': entries}
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {'status': 'error', 'message': str(e)}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def releases():
    result = fetch_and_parse_feed()
    return jsonify(result)

if __name__ == '__main__':
    app.run(debug=True, host='127.0.0.1', port=5000)
