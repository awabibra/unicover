import csv
import json
import re
import httpx

GITHUB_SEED_URL = "https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json"
OUTPUT_FILE = "perfect_global_seeds.json"

def create_deterministic_slug(name: str, country_code: str) -> str:
    clean = name.lower()
    clean = re.sub(r'[^a-z0-9\s-]', '', clean)
    clean = re.sub(r'[\s-]+', '-', clean).strip('-')
    return f"{clean}-{country_code.lower()}"

def load_local_geo_database():
    """
    Loads local city coordinates into a quick-lookup dictionary.
    Requires 'worldcities.csv' in the same directory.
    """
    geo_database = {}
    try:
        with open('worldcities.csv', mode='r', encoding='utf-8') as f:
            fieldnames = ['city', 'city_ascii', 'lat', 'lng', 'country', 'iso2', 'iso3', 'admin_name', 'capital', 'population', 'id']
            reader = csv.DictReader(f, fieldnames=fieldnames)
            
            first_row = next(reader, None)
            if first_row and first_row.get('city') != 'city':
                process_row(first_row, geo_database)
                
            for row in reader:
                process_row(row, geo_database)
    except FileNotFoundError:
        print("Warning: worldcities.csv not found. Running with fallback coordinates.")
    return geo_database

def process_row(row, geo_database):
    country_code = row['iso2'].upper()
    city_name = row['city_ascii'].lower()
    
    if country_code not in geo_database:
        geo_database[country_code] = {}
    
    geo_database[country_code][city_name] = {
        "lat": float(row['lat']),
        "lng": float(row['lng']),
        "city": row['city']
    }

def run_local_pipeline():
    print("Loading local geographic database...")
    geo_db = load_local_geo_database()
    
    print(f"Pulling global seed data from GitHub...")
    response = httpx.get(GITHUB_SEED_URL)
    if response.status_code != 200:
        return
        
    raw_unis = response.json()
    final_seeds = []
    unique_slugs = set()
    
    for entry in raw_unis:
        cc = entry.get("alpha_two_code", "")
        if not cc:
            continue
        cc = cc.upper()
        
        name = entry.get("name")
        country = entry.get("country")
        slug = create_deterministic_slug(name, cc)
        
        if slug in unique_slugs:
            continue
        unique_slugs.add(slug)
        
        # Determine ecosystem tier
        if cc in ["US", "GB", "SG", "CH"]:
            ecosystem = "global_hub"
        elif cc in ["SA", "AE", "QA", "HK"]:
            ecosystem = "emerging_frontier"
        else:
            ecosystem = "traditional_crucible"
            
        # Quick local lookup logic instead of a heavy web API loop
        lat, lng, city = None, None, "Unknown"
        
        # Try to find a matching city name within the text of the university name
        if cc in geo_db:
            for city_key, data in geo_db[cc].items():
                if city_key in name.lower():
                    lat = data["lat"]
                    lng = data["lng"]
                    city = data["city"]
                    break
                    
        final_seeds.append({
            "slug": slug,
            "name": name,
            "country": country,
            "city": city,
            "lat": lat,
            "lng": lng,
            "global_ranking": 9999,
            "ecosystem": ecosystem,
            "image_url": f"https://images.unicover.app/unis/{slug}.jpg",
            "domain": entry.get("domains")[0] if entry.get("domains") else None
        })
        
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(final_seeds, f, indent=2)
        
    print(f"Successfully matched and saved {len(final_seeds)} global records locally!")

if __name__ == "__main__":
    run_local_pipeline()
