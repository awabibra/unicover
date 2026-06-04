import fetch from 'node-fetch';

async function geocode(uniName) {
  const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(uniName)}&format=json&limit=1`);
  const data = await res.json();
  if (data && data.length > 0) {
    console.log(`${uniName} -> lat: ${data[0].lat}, lon: ${data[0].lon}`);
  } else {
    console.log(`${uniName} -> Not found`);
  }
}

await geocode('Harvard University');
await geocode('University of Cambridge');
await geocode('Peking University');
