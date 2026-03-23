
// MAP 1 BASIC //
var map = L.map("map1").setView([39.0, -105.5478], 5);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);
// MAP 1 BASIC //

// MAG COLORS FUNCTION // 
/*
 | Magnitude | Color             |
| --------- | ----------------- |
| 0         | #cccccc (gray)    |
| 1         | #1a8f1a (green)   |
| 2         | #8a8f1a (olive)   |
| 3         | #f2e600 (yellow)  |
| 4         | #f2c300 (gold)    |
| 5         | #f89c1c (orange)  |
| 6         | #ff1a1a (red)     |
| 7+        | #d11aff (magenta) |
*/


async function getData() {
  try {
    let ask = await fetch(
      "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson",
    );

    let res = await ask.json();

    return res.features.map(f => ({
      magnitude: f.properties.mag,
      title: f.properties.title,
      date: new Date(f.properties.time),
      code: f.properties.code,
      place: f.properties.place,

      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0]
    }));

  } catch (error) {
    console.error("Error fetching earthquake data:", error);
  }
}

getData().then(data => {
  data.forEach(eq => {
    L.circleMarker([eq.lat, eq.lng], {
      radius: eq.magnitude * 4, 
      fillOpacity: 0.5
      
    })
    .addTo(map)
    .bindPopup(`
      <strong>${eq.title}</strong><br>
      Magnitude: ${eq.magnitude}<br>
      Location: ${eq.place}<br>
      Date: ${eq.date}<br>
      Code: ${eq.code}<br>
 
    `);
  });
});

getData().then(((data)=>console.log(data)));

